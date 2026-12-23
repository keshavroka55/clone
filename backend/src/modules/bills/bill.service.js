import prisma from "../../prisma.js";
import pkg from 'number-to-words';
const {toWords: numberToWords} = pkg;


// ── Helpers ──────────────────────────────────────────────────────────────────

// Arbitrary constant used as the advisory-lock id for bill numbering
const BILL_NUMBER_LOCK_KEY = 74120001;

// Bill dates arrive from clients as date-only strings ("2026-04-01"), which
// are stored as UTC midnight. A date-only *end* filter therefore has to reach
// the end of that day, otherwise "today → today" matches nothing.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const parseRangeStart = (value) => new Date(value);
const parseRangeEnd = (value) =>
  DATE_ONLY.test(String(value)) ? new Date(`${value}T23:59:59.999Z`) : new Date(value);

async function generateBillNumber(db = prisma) {
  const last = await db.bill.findFirst({ orderBy: { id: "desc" } });
  const next = last ? last.id + 1 : 1;
  return `BILL-${String(next).padStart(4, "0")}`;
}

function toWords(amount) {
  const n = Math.floor(Number(amount));
  const words = numberToWords(n);
  return `${words.charAt(0).toUpperCase() + words.slice(1)} Rupees Only`;
}

function calculateTotals(items) {
  const subtotal = items.reduce((sum, item) => {
    return sum + Number(item.quantity) * Number(item.rate);
  }, 0);
  return { subtotal, taxAmount: 0, totalAmount: subtotal };
}

function sanitizePaidAmount(paidAmount, totalAmount) {
  const raw = Number(paidAmount);
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return Number(Math.min(raw, Number(totalAmount)).toFixed(2));
}

async function resolveBillItems(items, userId, db) {
  const productIds = [...new Set(items
    .map((item) => item.productId)
    .filter((id) => id !== null && id !== undefined)
    .map(Number))];

  if (productIds.some((id) => !Number.isInteger(id) || id < 1)) {
    throw new Error("Invalid product selected for a bill item");
  }

  const products = productIds.length
    ? await db.product.findMany({
        where: { id: { in: productIds }, createdById: userId, isActive: true },
        select: { id: true, name: true, price: true, unit: true },
      })
    : [];
  const productsById = new Map(products.map((product) => [product.id, product]));

  if (productsById.size !== productIds.length) {
    throw new Error("One or more selected products are unavailable");
  }

  return items.map((item) => {
    if (item.productId === null || item.productId === undefined) {
      return { ...item, productId: null };
    }

    const product = productsById.get(Number(item.productId));
    return {
      ...item,
      productId: product.id,
      description: product.name,
      unit: product.unit,
      rate: Number(product.price),
    };
  });
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

export async function createBill(data, userId) {
  const billStatus = data.status || "DRAFT";

  // billNumber is derived from the latest bill id, so two simultaneous requests
  // (e.g. a double-tap on a phone) would both compute the same number and one
  // would fail on the unique column. A transaction-scoped advisory lock makes
  // "read latest number → insert" strictly one-at-a-time; it is released
  // automatically on commit/rollback.
  return prisma.$transaction(async (tx) => {
    const items = await resolveBillItems(data.items, userId, tx);
    const { subtotal, taxAmount, totalAmount } = calculateTotals(items);
    const paidAmount = sanitizePaidAmount(data.paidAmount, totalAmount);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BILL_NUMBER_LOCK_KEY})`;
    const billNumber = await generateBillNumber(tx);
    return insertBill(tx, {
      data: { ...data, items },
      userId,
      billNumber,
      subtotal,
      taxAmount,
      totalAmount,
      paidAmount,
      billStatus,
    });
  });
}

function insertBill(db, { data, userId, billNumber, subtotal, taxAmount, totalAmount, paidAmount, billStatus }) {
  return db.bill.create({
    data: {
      billNumber,
      customerName: data.customerName,
      customerAddress: data.customerAddress || null,
      customerPAN: data.customerPAN || null,
      saleDate: new Date(data.saleDate),
      subtotal,
      taxAmount,
      totalAmount,
      paidAmount,
      amountInWords: toWords(totalAmount),
      note: data.note || null,
      status: billStatus,
      createdById: userId,
      items: {
        create: data.items.map((item, idx) => ({
          serialNo: idx + 1,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit || "kg",
          rate: item.rate,
          amount: Number(item.quantity) * Number(item.rate),
          productId: item.productId ?? null,
        })),
      },
    },
    include: { items: true, createdBy: { select: { name: true } } },
  });
}

export async function getAllBills({ search, startDate, endDate, status, page = 1, limit = 20 }, userId) {
  const where = { createdById: userId };
  if (search) {
    where.OR = [
      { billNumber: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
    ];
  }
  if (status) where.status = status;
  if (startDate || endDate) {
    where.saleDate = {};
    if (startDate) where.saleDate.gte = parseRangeStart(startDate);
    if (endDate) where.saleDate.lte = parseRangeEnd(endDate);
  }

  const [bills, total] = await Promise.all([
    prisma.bill.findMany({
      where,
      skip: (page - 1) * limit,
      take: Number(limit),
      orderBy: [
        { createdAt: "desc" },
        { id: "desc" },
      ],
      include: { items: true, createdBy: { select: { name: true } } },
    }),
    prisma.bill.count({ where }),
  ]);

  return { bills, total, page: Number(page), pages: Math.ceil(total / limit) };
}

export async function getBillById(id, userId) {
  return prisma.bill.findFirstOrThrow({
    where: { id: Number(id), createdById: userId },
    include: { items: true, createdBy: { select: { name: true } } },
  });
}

export async function updateBill(id, data, userId) {
  const billStatus = data.status || "DRAFT";
  return prisma.$transaction(async (tx) => {
    const existingBill = await tx.bill.findFirst({
      where: { id: Number(id), createdById: userId },
      select: { id: true },
    });
    if (!existingBill) {
      throw new Error("Record to update not found");
    }

    const items = await resolveBillItems(data.items, userId, tx);
    const { subtotal, taxAmount, totalAmount } = calculateTotals(items);
    const paidAmount = sanitizePaidAmount(data.paidAmount, totalAmount);
    await tx.billItem.deleteMany({ where: { billId: Number(id) } });

    return tx.bill.update({
      where: { id: Number(id) },
      data: {
        customerName: data.customerName,
        customerAddress: data.customerAddress || null,
        customerPAN: data.customerPAN || null,
        saleDate: new Date(data.saleDate),
        subtotal,
        taxAmount,
        totalAmount,
        paidAmount,
        amountInWords: toWords(totalAmount),
        note: data.note || null,
        status: billStatus,
        items: {
          create: items.map((item, idx) => ({
            serialNo: idx + 1,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit || "kg",
            rate: item.rate,
            amount: Number(item.quantity) * Number(item.rate),
            productId: item.productId ?? null,
          })),
        },
      },
      include: { items: true },
    });
  });
}

export async function deleteBill(id, userId) {
  const existingBill = await prisma.bill.findFirst({
    where: { id: Number(id), createdById: userId },
    select: { id: true },
  });
  if (!existingBill) {
    throw new Error("Record to delete does not exist");
  }

  return prisma.bill.delete({ where: { id: Number(id) } });
}

export async function getSummary(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 7);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [daily, weekly, monthly] = await Promise.all([
    prisma.bill.aggregate({
      where: { saleDate: { gte: today }, status: "CONFIRMED", createdById: userId },
      _sum: { totalAmount: true }, _count: true,
    }),
    prisma.bill.aggregate({
      where: { saleDate: { gte: weekStart }, status: "CONFIRMED", createdById: userId },
      _sum: { totalAmount: true }, _count: true,
    }),
    prisma.bill.aggregate({
      where: { saleDate: { gte: monthStart }, status: "CONFIRMED", createdById: userId },
      _sum: { totalAmount: true }, _count: true,
    }),
  ]);

  return {
    daily: { total: daily._sum.totalAmount || 0, count: daily._count },
    weekly: { total: weekly._sum.totalAmount || 0, count: weekly._count },
    monthly: { total: monthly._sum.totalAmount || 0, count: monthly._count },
  };
}
