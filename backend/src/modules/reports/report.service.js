import prisma from "../../prisma.js";
import * as khataService from "../khata/khataService.js";

export const getOverview = async (userId) => {
  const [products, dues, draftCount] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true, createdById: userId }, select: { id: true, name: true, stock: true, lowStockAlert: true, unit: true } }),
    khataService.getOutstandingBalances(userId),
    prisma.bill.count({ where: { createdById: userId, status: "DRAFT" } }),
  ]);
  const low = products.filter((p) => p.stock <= p.lowStockAlert).sort((a, b) => a.stock - b.stock);
  return {
    inventory: { lowStockCount: low.length, outOfStockCount: low.filter((p) => p.stock <= 0).length, lowStock: low.slice(0, 5) },
    khata: { outstandingTotal: dues.reduce((s, k) => s + Number(k.balance), 0), customersWithBalance: dues.length },
    bills: { draftCount },
  };
};
