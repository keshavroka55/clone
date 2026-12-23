import prisma from "../../prisma.js";
import { recordAbsoluteStockChange } from "./stock.service.js";

const isWholeNumberAtLeastZero = (v) => Number.isInteger(v) && v >= 0;

// Get all products — with optional filters
export const getAllProducts = async (query, userId) => {
  const { categoryId, search, lowStock } = query;

  const where = {
    isActive: true,
    createdById: userId,
    // filter by category if provided
    ...(categoryId && { categoryId: parseInt(categoryId) }),
    // search by product name
    ...(search && {
      name: { contains: search, mode: "insensitive" },
    }),
    // only show low stock products
    ...(lowStock === "true" && {
      stock: { lte: prisma.product.fields.lowStockAlert },
    }),
  };

  return await prisma.product.findMany({
    where,
    include: {
      category: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
    },
    orderBy: { name: "asc" },
  });
};

// Get single product
export const getProductById = async (id, userId) => {
  return await prisma.product.findFirst({
    where: { id, createdById: userId },
    include: {
      category: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
};

// Search products by name — used when admin logs a sale
export const searchProducts = async (search, userId) => {
  return await prisma.product.findMany({
    where: {
      isActive: true,
      createdById: userId,
      name: { contains: search, mode: "insensitive" },
    },
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      unit: true,
      category: { select: { id: true, name: true } },
    },
    take: 10, // limit to 10 results for search dropdown
  });
};

// Create product
export const createProduct = async (data, userId) => {
  const initialStock = data.stock || 0;
  if (!isWholeNumberAtLeastZero(initialStock)) {
    throw new Error("Stock must be a whole number of 0 or more");
  }

  return await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        price: data.price,
        stock: initialStock,
        lowStockAlert: data.lowStockAlert || 10,
        unit: data.unit || "kg",
        createdById: userId, // from JWT token
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    await recordAbsoluteStockChange(tx, {
      productId: product.id,
      userId,
      previousStock: 0,
      newStock: initialStock,
      reason: "INITIAL",
      note: "Opening stock",
    });

    return product;
  });
};

// Update product
export const updateProduct = async (id, data, userId) => {
  const product = await prisma.product.findFirst({ where: { id, createdById: userId } });
  if (!product) throw new Error("Product not found");

  // If changing category, verify new category exists
  if (data.categoryId && data.categoryId !== product.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, createdById: userId },
    });
    if (!category) throw new Error("Category not found");
    if (!category.isActive) throw new Error("Cannot move product to inactive category");
  }

  if (data.stock !== undefined && !isWholeNumberAtLeastZero(data.stock)) {
    throw new Error("Stock must be a whole number of 0 or more");
  }

  return await prisma.$transaction(async (tx) => {
    // Re-read inside the transaction so the recorded "previous stock" is exact
    const before = await tx.product.findFirst({
      where: { id, createdById: userId },
      select: { stock: true },
    });

    const updated = await tx.product.update({
      where: { id },
      data: {
        name: data.name?.trim(),
        description: data.description?.trim(),
        price: data.price,
        stock: data.stock,
        lowStockAlert: data.lowStockAlert,
        unit: data.unit,
        categoryId: data.categoryId,
        isActive: data.isActive,
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    if (data.stock !== undefined) {
      await recordAbsoluteStockChange(tx, {
        productId: id,
        userId,
        previousStock: before.stock,
        newStock: updated.stock,
        reason: "CORRECTION",
        note: "Edited from product form",
      });
    }

    return updated;
  });
};

// Soft delete product
export const deleteProduct = async (id, userId) => {
  const product = await prisma.product.findFirst({ where: { id, createdById: userId } });
  if (!product) throw new Error("Product not found");

  return await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });
};

// Get low stock products — for dashboard alert
export const getLowStockProducts = async (userId) => {
  const products = await prisma.product.findMany({
    where: { isActive: true, createdById: userId },
    include: {
      category: { select: { id: true, name: true } },
    },
  });

  // Filter where current stock is below or equal to lowStockAlert threshold
  return products.filter((p) => p.stock <= p.lowStockAlert);
};