import prisma from "../../prisma.js";

// ─────────────────────────────────────────────────────────────
// INTERNAL HELPER: find & validate a khata
// ─────────────────────────────────────────────────────────────
const _getKhataOrThrow = async (customerId, userId = null, tx = prisma) => {
  const khata = await tx.khata.findUnique({
    where: { customerId },
    include: { customer: { select: { createdById: true } } },
  });
  if (!khata) {
    const err = new Error(`No khata found for customer #${customerId}`);
    err.statusCode = 404;
    throw err;
  }

  // Ownership enforcement: if customer has an owner, only that admin can access
  if (userId !== null && khata.customer?.createdById && khata.customer.createdById !== userId) {
    const err = new Error("Access denied: khata does not belong to you");
    err.statusCode = 403;
    throw err;
  }

  return khata;
};

// ─────────────────────────────────────────────────────────────
// ADD CREDIT ENTRY  (Customer bought items → debt goes UP)
//
// Real-world flow:
//   1. Shopkeeper creates a Bill for the customer
//   2. Calls this function with the billId
//   3. A CREDIT entry is recorded in the khata
//   4. Khata totals are updated atomically
// ─────────────────────────────────────────────────────────────
export const addCreditEntry = async ({
  customerId,
  billId,
  amount,
  note = null,
  entryDate,
  userId = null,
}) => {
  const normalizedBillId = billId ? parseInt(billId) : null;
  const normalizedAmount = amount !== undefined && amount !== null ? parseFloat(amount) : null;
  const normalizedDate = entryDate ? new Date(entryDate) : new Date();

  if (Number.isNaN(normalizedDate.getTime())) {
    const err = new Error("Invalid entry date");
    err.statusCode = 400;
    throw err;
  }

  const result = await prisma.$transaction(async (tx) => {
    const khata = await _getKhataOrThrow(customerId, userId, tx);

    let creditAmount = normalizedAmount;
    let resolvedBillId = null;
    let finalNote = note;

    // Attach existing bill (auto amount from bill total)
    if (normalizedBillId) {
      const bill = await tx.bill.findUnique({
        where: { id: normalizedBillId },
        select: {
          id: true,
          billNumber: true,
          totalAmount: true,
          customerName: true,
          saleDate: true,
          createdById: true,
        },
      });

      // Treat another admin's bill exactly like a missing one (don't reveal it exists)
      if (!bill || (userId !== null && bill.createdById !== userId)) {
        const err = new Error("Bill not found");
        err.statusCode = 404;
        throw err;
      }

      // same bill cannot be attached twice (billId is unique in KhataEntry)
      const duplicate = await tx.khataEntry.findFirst({
        where: { billId: normalizedBillId },
        select: { id: true },
      });
      if (duplicate) {
        const err = new Error(`Bill #${normalizedBillId} is already attached in khata`);
        err.statusCode = 409;
        throw err;
      }

      creditAmount = parseFloat(bill.totalAmount);
      resolvedBillId = bill.id;
      finalNote = finalNote || `Bill ${bill.billNumber || `#${bill.id}`} attached to khata`;
    }

    // Manual credit entry
    if (!creditAmount || creditAmount <= 0) {
      const err = new Error("Credit amount must be greater than 0");
      err.statusCode = 400;
      throw err;
    }

    const entry = await tx.khataEntry.create({
      data: {
        khataId: khata.id,
        type: "CREDIT",
        amount: creditAmount,
        billId: resolvedBillId,
        note: finalNote || "Manual credit entry",
        entryDate: normalizedDate,
      },
    });

    const updatedKhata = await tx.khata.update({
      where: { id: khata.id },
      data: {
        totalCredit: { increment: creditAmount },
        balance: { increment: creditAmount },
      },
    });

    return { entry, khata: updatedKhata };
  });

  return result;
};

// ─────────────────────────────────────────────────────────────
// ADD PAYMENT  (Customer pays cash → debt goes DOWN)
//
// Real-world flow:
//   1. Customer comes in and pays some/all of their balance
//   2. Shopkeeper records the payment amount
//   3. A PAYMENT entry is created
//   4. Khata balance is reduced
//
// Note: partial payments are totally fine.
//       Customer with balance 500 can pay 200 today.
// ─────────────────────────────────────────────────────────────
export const addPayment = async (customerId, amount, note = null, userId = null) => {
  // Validate amount
  if (!amount || parseFloat(amount) <= 0) {
    const err = new Error("Payment amount must be greater than 0");
    err.statusCode = 400;
    throw err;
  }

  const result = await prisma.$transaction(async (tx) => {
    const khata = await _getKhataOrThrow(customerId, userId, tx);

    // Business rule: don't let payment exceed current balance
    // (overpayment would make balance negative – treat as error in most shops)
    if (parseFloat(amount) > parseFloat(khata.balance)) {
      const err = new Error(
        `Payment (${amount}) exceeds current balance (${khata.balance}). ` +
        `Cannot overpay in khata system.`
      );
      err.statusCode = 400;
      throw err;
    }

    // 1. Create the payment entry (enum value: DEBIT)
    const entry = await tx.khataEntry.create({
      data: {
        khataId: khata.id,
        type: "DEBIT",
        amount,
        note: note || "Cash payment received",
        entryDate: new Date(),
      },
    });

    // 2. Update khata totals
    // totalPaid goes UP, balance goes DOWN (customer owes less)
    const updatedKhata = await tx.khata.update({
      where: { id: khata.id },
      data: {
        totalPaid: { increment: amount },
        balance: { decrement: amount },
      },
    });

    return { entry, khata: updatedKhata };
  });

  return result;
};

// ─────────────────────────────────────────────────────────────
// GET KHATA DETAILS  (full ledger for one customer)
// Includes all entries, sorted newest first – like a passbook
// ─────────────────────────────────────────────────────────────
export const getKhataByCustomer = async (customerId, { page = 1, limit = 20 } = {}, userId = null) => {
  const khata = await _getKhataOrThrow(customerId, userId);

  const skip = (page - 1) * limit;

  // Fetch entries paginated
  const [entries, totalCount] = await Promise.all([
    prisma.khataEntry.findMany({
      where: { khataId: khata.id },
      include: {
        bill: {
          select: {
            id: true,
            billNumber: true,
            totalAmount: true,
            note: true,
            saleDate: true,
            createdAt: true,
            items: {
              select: {
                id: true,
                description: true,
                quantity: true,
                unit: true,
              },
            },
          },
        },
      },
      orderBy: { entryDate: "desc" },
      skip,
      take: limit,
    }),
    prisma.khataEntry.count({ where: { khataId: khata.id } }),
  ]);

  return {
    khata: {
      id: khata.id,
      totalCredit: khata.totalCredit,
      totalPaid: khata.totalPaid,
      balance: khata.balance,
      customerId: khata.customerId,
    },
    entries,
    pagination: {
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
};

// ─────────────────────────────────────────────────────────────
// GET KHATA SUMMARY  (quick balance check – no entries)
// Useful for showing balance on customer card/list
// ─────────────────────────────────────────────────────────────
export const getKhataSummary = async (customerId, userId = null) => {
  const khata = await _getKhataOrThrow(customerId, userId);
  return {
    id: khata.id,
    totalCredit: khata.totalCredit,
    totalPaid: khata.totalPaid,
    balance: khata.balance,
  };
};

// ─────────────────────────────────────────────────────────────
// GET ALL CUSTOMERS WITH OUTSTANDING BALANCE
// Useful for: "Who owes me money right now?"
// ─────────────────────────────────────────────────────────────
export const getOutstandingBalances = async (userId = null) => {
  // Only include khatas belonging to the current admin (if ownership exists)
  const where = {
    OR: [
      // Owned by user
      { balance: { gt: 0 }, customer: { is: { createdById: userId } } },
      // Legacy/unowned customers (createdById IS NULL)
      { balance: { gt: 0 }, customer: { is: { createdById: null } } },
    ],
  };

  // If userId not provided, return all with balance > 0
  const finalWhere = userId === null ? { balance: { gt: 0 } } : where;

  const khatas = await prisma.khata.findMany({
    where: finalWhere,
    include: {
      customer: {
        select: { id: true, name: true, phone: true, address: true },
      },
    },
    orderBy: { balance: "desc" }, // biggest debtors first
  });

  return khatas;
};

// ─────────────────────────────────────────────────────────────
// DELETE / REVERSE AN ENTRY  (mistake correction)
//
// Real-world: shopkeeper added wrong amount, wants to reverse it
// This does NOT delete – it reverses by creating an opposite entry
// (keeps audit trail intact)
// ─────────────────────────────────────────────────────────────
export const reverseEntry = async (entryId, reason, userId = null) => {
  const entry = await prisma.khataEntry.findUnique({
    where: { id: entryId },
    include: { khata: { include: { customer: { select: { createdById: true } } } } },
  });

  if (!entry) {
    const err = new Error("Khata entry not found");
    err.statusCode = 404;
    throw err;
  }

  if (userId !== null && entry.khata?.customer?.createdById && entry.khata.customer.createdById !== userId) {
    const err = new Error("Access denied: cannot reverse entry for a khata you don't own");
    err.statusCode = 403;
    throw err;
  }

  // Already a reversal entry? Don't allow reversing a reversal
  if (entry.note && entry.note.startsWith("[REVERSAL]")) {
    const err = new Error("Cannot reverse a reversal entry");
    err.statusCode = 400;
    throw err;
  }

  const reverseType = entry.type === "CREDIT" ? "DEBIT" : "CREDIT";

  const result = await prisma.$transaction(async (tx) => {
    // Create the opposite entry
    const reversalEntry = await tx.khataEntry.create({
      data: {
        khataId: entry.khataId,
        type: reverseType,
        amount: entry.amount,
        note: `[REVERSAL] of entry #${entryId}. Reason: ${reason}`,
        entryDate: new Date(),
      },
    });

    // Fix khata totals
    let khataUpdate;
    if (entry.type === "CREDIT") {
      // Reversing a credit: credit was wrong, reduce totalCredit + balance
      khataUpdate = {
        totalCredit: { decrement: entry.amount },
        balance: { decrement: entry.amount },
      };
    } else {
      // Reversing a payment: payment was wrong, reduce totalPaid + increase balance
      khataUpdate = {
        totalPaid: { decrement: entry.amount },
        balance: { increment: entry.amount },
      };
    }

    const updatedKhata = await tx.khata.update({
      where: { id: entry.khataId },
      data: khataUpdate,
    });

    // NOTE: the original entry is kept for the audit trail and still holds its
    // billId (KhataEntry.billId is unique). BillStatus has no "PENDING" value,
    // so the bill itself is left untouched; the reversal entry is what offsets it.

    return { reversalEntry, khata: updatedKhata };
  });

  return result;
};
