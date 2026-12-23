import prisma from "../../prisma.js";

// ─────────────────────────────────────────────────────────────
// CREATE CUSTOMER + KHATA  (always together – real shop logic)
// When a new customer walks in, you register them AND open
// their khata immediately so it's ready for first bill.
// ─────────────────────────────────────────────────────────────
export const createCustomerWithKhata = async ({ name, phone, address, createdById = null }) => {
  const normalizedName = name?.trim();
  const normalizedPhone = phone?.trim();
  const normalizedAddress = address?.trim() || null;

  if (!normalizedName || !normalizedPhone) {
    const err = new Error("Name and phone are required");
    err.statusCode = 400;
    throw err;
  }

  // NOTE:
  // - Same name is allowed (many customers can share a name)
  // - Phone must be unique
  const existing = await prisma.customer.findUnique({ where: { phone: normalizedPhone } });
  if (existing?.isActive) {
    const err = new Error(`Customer with phone ${normalizedPhone} already exists`);
    err.statusCode = 409;
    throw err;
  }

  // Use a transaction: both customer + khata must succeed or both rollback
  const result = await prisma.$transaction(async (tx) => {
    let customer;
    let khata;

    // If customer exists but was deactivated, reactivate instead of failing
    if (existing && !existing.isActive) {
      customer = await tx.customer.update({
        where: { id: existing.id },
        data: {
          name: normalizedName,
          address: normalizedAddress,
          isActive: true,
        },
      });

      khata = await tx.khata.upsert({
        where: { customerId: customer.id },
        update: {},
        create: { customerId: customer.id },
      });
    } else {
      customer = await tx.customer.create({
        data: { name: normalizedName, phone: normalizedPhone, address: normalizedAddress, createdById: createdById },
      });

      khata = await tx.khata.create({
        data: {
          customerId: customer.id,
          // balance starts at 0 – customer owes nothing yet
        },
      });
    }

    return { customer, khata };
  });

  return result;
};

// ─────────────────────────────────────────────────────────────
// GET ALL CUSTOMERS  (with their current balance summary)
// ─────────────────────────────────────────────────────────────
export const getAllCustomers = async ({ includeInactive = false } = {}, userId = null) => {
  const where = {
    isActive: includeInactive ? undefined : true,
  };
  if (userId !== null) where.createdById = userId;

  const customers = await prisma.customer.findMany({
    where,
    include: {
      khata: {
        select: {
          id: true,
          totalCredit: true,
          totalPaid: true,
          balance: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return customers;
};

// ─────────────────────────────────────────────────────────────
// GET SINGLE CUSTOMER  (full profile with balance)
// ─────────────────────────────────────────────────────────────
export const getCustomerById = async (customerId, userId = null) => {
  const where = { id: customerId };
  if (userId !== null) where.createdById = userId;

  const customer = await prisma.customer.findFirst({
    where,
    include: {
      khata: {
        select: {
          id: true,
          totalCredit: true,
          totalPaid: true,
          balance: true,
        },
      },
    },
  });

  if (!customer) {
    const err = new Error("Customer not found");
    err.statusCode = 404;
    throw err;
  }

  return customer;
};

// ─────────────────────────────────────────────────────────────
// UPDATE CUSTOMER  (name, phone, address)
// ─────────────────────────────────────────────────────────────
export const updateCustomer = async (customerId, { name, phone, address }, userId = null) => {
  // Make sure they exist first and belong to the user (if userId provided)
  await getCustomerById(customerId, userId);

  // If changing phone, check it's not taken by someone else
  if (phone) {
    const conflict = await prisma.customer.findFirst({
      where: { phone, NOT: { id: customerId } },
    });
    if (conflict) {
      const err = new Error(`Phone ${phone} is already used by another customer`);
      err.statusCode = 409;
      throw err;
    }
  }

  const updated = await prisma.customer.update({
    where: { id: customerId },
    data: { name, phone, address },
  });

  return updated;
};

// ─────────────────────────────────────────────────────────────
// SOFT DELETE  (mark inactive – never hard delete in real shops)
// You always want transaction history even if customer leaves
// ─────────────────────────────────────────────────────────────
export const deactivateCustomer = async (customerId, userId = null) => {
  await getCustomerById(customerId, userId);

  const updated = await prisma.customer.update({
    where: { id: customerId },
    data: { isActive: false },
  });

  return updated;
};

// ─────────────────────────────────────────────────────────────
// SEARCH CUSTOMERS  (by name or phone – for quick lookup)
// ─────────────────────────────────────────────────────────────
export const searchCustomers = async (query, userId = null) => {
  const where = {
    isActive: true,
    OR: [
      { name: { contains: query, mode: "insensitive" } },
      { phone: { contains: query } },
    ],
  };
  if (userId !== null) where.createdById = userId;

  const customers = await prisma.customer.findMany({
    where,
    include: {
      khata: {
        select: { balance: true },
      },
    },
    take: 20, // limit results for performance
  });

  return customers;
};
