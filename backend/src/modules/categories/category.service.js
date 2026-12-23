import prisma from "../../prisma.js";

// Get all active categories with product count
export const getAllCategories = async (userId) => {
  return await prisma.category.findMany({
    where: { isActive: true, createdById: userId },
    include: {
      _count: {
        select: { products: true }, // shows how many products per category
      },
    },
    orderBy: { name: "asc" },
  });
};

// Get single category by id
export const getCategoryById = async (id, userId) => {
  return await prisma.category.findFirst({
    where: { id, createdById: userId },
    include: {
      products: {
        where: { isActive: true, createdById: userId },
        select: { id: true, name: true, price: true, stock: true, unit: true },
      },
    },
  });
};

// Create category
export const createCategory = async (data, userId) => {
  const normalizedName = data.name?.trim();
  if (!normalizedName) {
    throw new Error("Category name is required");
  }

  // Check duplicate name among active categories only
  const existingActive = await prisma.category.findFirst({
    where: {
      createdById: userId,
      isActive: true,
      name: { equals: normalizedName, mode: "insensitive" },
    },
  });
  if (existingActive) {
    throw new Error("Category with this name already exists");
  }

  // If same category was soft-deleted before, reactivate it instead of inserting a new row
  const existingInactive = await prisma.category.findFirst({
    where: {
      createdById: userId,
      isActive: false,
      name: { equals: normalizedName, mode: "insensitive" },
    },
  });
  if (existingInactive) {
    return await prisma.category.update({
      where: { id: existingInactive.id },
      data: {
        name: normalizedName,
        description: data.description?.trim() || null,
        isActive: true,
      },
    });
  }

  return await prisma.category.create({
    data: {
      name: normalizedName,
      description: data.description?.trim() || null,
      createdById: userId,
    },
  });
};

// Update category
export const updateCategory = async (id, data, userId) => {
  // Check exists
  const category = await prisma.category.findFirst({ where: { id, createdById: userId } });
  if (!category) throw new Error("Category not found");

  const nextName = data.name?.trim() || category.name;
  const nextIsActive = data.isActive ?? category.isActive;

  // Check duplicate active name (case-insensitive) when resulting record is active
  if (nextIsActive) {
    const existing = await prisma.category.findFirst({
      where: {
        createdById: userId,
        isActive: true,
        id: { not: id },
        name: { equals: nextName, mode: "insensitive" },
      },
    });
    if (existing) throw new Error("Category with this name already exists");
  }

  return await prisma.category.update({
    where: { id },
    data: {
      name: data.name?.trim(),
      description: data.description?.trim(),
      isActive: data.isActive,
    },
  });
};

// Soft delete — never hard delete, protects sales history
export const deleteCategory = async (id, userId) => {
  const category = await prisma.category.findFirst({ where: { id, createdById: userId } });
  if (!category) throw new Error("Category not found");

  // Check if category has active products
  const productCount = await prisma.product.count({
    where: { categoryId: id, isActive: true, createdById: userId },
  });
  if (productCount > 0) {
    throw new Error(
      `Cannot delete — ${productCount} active products exist in this category. Deactivate them first.`
    );
  }

  return await prisma.category.update({
    where: { id },
    data: { isActive: false },
  });
};