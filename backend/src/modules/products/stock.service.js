import prisma from "../../prisma.js";

// Reasons an admin may pick when adjusting stock by hand.
// (INITIAL / SALE / SALE_REVERSAL are written automatically by other flows.)
export const MANUAL_REASONS = ["RESTOCK", "DAMAGE", "CORRECTION", "OTHER"];

const isWholeNumber = (value) => typeof value === "number" && Number.isInteger(value);

/**
 * The single place where Product.stock is changed *relatively* (+/-).
 *
 * Runs inside the caller's transaction so the stock change and its history row
 * commit or roll back together. A decrease is conditional on enough stock being
 * available at write time, which also closes the read-then-write race where two
 * simultaneous sales could push stock below zero.
 *
 * @param tx       Prisma transaction client
 * @param product  { id, unit } of an already-verified, owned product
 * @returns        { newStock, adjustment }
 */
export const applyStockChange = async (tx, { product, userId, change, reason, note = null }) => {
  if (!isWholeNumber(change) || change === 0) {
    throw new Error("Stock change must be a non-zero whole number");
  }

  if (change < 0) {
    const result = await tx.product.updateMany({
      where: { id: product.id, createdById: userId, stock: { gte: -change } },
      data: { stock: { increment: change } },
    });
    if (result.count === 0) {
      const current = await tx.product.findFirst({
        where: { id: product.id, createdById: userId },
        select: { stock: true, unit: true },
      });
      if (!current) throw new Error("Product not found");
      throw new Error(`Insufficient stock. Available: ${current.stock} ${current.unit}`);
    }
  } else {
    await tx.product.update({
      where: { id: product.id },
      data: { stock: { increment: change } },
    });
  }

  const { stock: newStock } = await tx.product.findUnique({
    where: { id: product.id },
    select: { stock: true },
  });

  const adjustment = await tx.stockAdjustment.create({
    data: {
      productId: product.id,
      createdById: userId,
      change,
      previousStock: newStock - change,
      newStock,
      reason,
      note: note?.toString().trim() || null,
    },
  });

  return { newStock, adjustment };
};

/**
 * Records a stock change that was already applied as an absolute value
 * (product create / edit form). No-op when nothing changed.
 */
export const recordAbsoluteStockChange = async (tx, { productId, userId, previousStock, newStock, reason, note = null }) => {
  if (previousStock === newStock) return null;
  return tx.stockAdjustment.create({
    data: {
      productId,
      createdById: userId,
      change: newStock - previousStock,
      previousStock,
      newStock,
      reason,
      note,
    },
  });
};

// ─────────────────────────────────────────
// Manual adjustment (restock, damage, count correction)
// ─────────────────────────────────────────
export const adjustStock = async (productId, { change, reason, note }, userId) => {
  const numericChange = typeof change === "string" && change.trim() !== "" ? Number(change) : change;

  if (!isWholeNumber(numericChange) || numericChange === 0) {
    throw new Error("change must be a non-zero whole number");
  }

  const finalReason = reason || (numericChange > 0 ? "RESTOCK" : "CORRECTION");
  if (!MANUAL_REASONS.includes(finalReason)) {
    throw new Error(`reason must be one of: ${MANUAL_REASONS.join(", ")}`);
  }
  if (finalReason === "RESTOCK" && numericChange < 0) {
    throw new Error("A restock must add stock (use a positive change)");
  }
  if (finalReason === "DAMAGE" && numericChange > 0) {
    throw new Error("Damaged stock must reduce stock (use a negative change)");
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: productId, createdById: userId },
      select: { id: true, unit: true, isActive: true },
    });
    if (!product) throw new Error("Product not found");
    if (!product.isActive) throw new Error("Cannot adjust stock of an inactive product");

    const { adjustment } = await applyStockChange(tx, {
      product,
      userId,
      change: numericChange,
      reason: finalReason,
      note,
    });

    const updated = await tx.product.findUnique({
      where: { id: productId },
      include: { category: { select: { id: true, name: true } } },
    });
    return { product: updated, adjustment };
  });
};

// ─────────────────────────────────────────
// History (all products, or one product)
// ─────────────────────────────────────────
export const getStockHistory = async (query, userId) => {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 30, 1), 100);
  const productId = query.productId ? Number.parseInt(query.productId, 10) : null;

  const where = {
    createdById: userId,
    ...(productId && !Number.isNaN(productId) ? { productId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.stockAdjustment.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: { product: { select: { id: true, name: true, unit: true } } },
    }),
    prisma.stockAdjustment.count({ where }),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
};
