import * as khataService from "./khataService.js";
import { successResponse, errorResponse } from "../../utils/response.js";

// POST /api/khata/credit
// Body: { billId, customerId, note? }
// Called after a bill is created to record it in the khata
export const addCreditEntry = async (req, res) => {
  try {
    const { billId, customerId, amount, note, entryDate } = req.body;

    if (!customerId) {
      return errorResponse(res, 400, "customerId is required");
    }

    // At least one source of credit must be provided
    // - attach an existing bill (billId)
    // - or manual amount entry (amount)
    if (!billId && !amount) {
      return errorResponse(res, 400, "Either billId or amount is required");
    }

    const data = await khataService.addCreditEntry({
      customerId: parseInt(customerId),
      billId: billId ? parseInt(billId) : undefined,
      amount: amount !== undefined ? parseFloat(amount) : undefined,
      note,
      entryDate,
      userId: req.user?.id,
    });

    return successResponse(res, 201, "Credit entry added to khata", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to add credit entry", error.message);
  }
};

// POST /api/khata/payment
// Body: { customerId, amount, note? }
// Called when customer pays cash
export const addPayment = async (req, res) => {
  try {
    const { customerId, amount, note } = req.body;

    if (!customerId || !amount) {
      return errorResponse(res, 400, "customerId and amount are required");
    }

    if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return errorResponse(res, 400, "Amount must be a positive number");
    }

    const data = await khataService.addPayment(
      parseInt(customerId),
      parseFloat(amount),
      note,
      req.user?.id
    );

    return successResponse(res, 201, "Payment recorded successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to add payment", error.message);
  }
};

// GET /api/khata/customer/:customerId
// Full khata ledger with all entries (paginated)
export const getKhata = async (req, res) => {
  try {
    const customerId = parseInt(req.params.customerId);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const data = await khataService.getKhataByCustomer(customerId, { page, limit }, req.user?.id);
    return successResponse(res, 200, "Khata fetched successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to fetch khata", error.message);
  }
};

// GET /api/khata/customer/:customerId/summary
// Quick balance check
export const getKhataSummary = async (req, res) => {
  try {
    const customerId = parseInt(req.params.customerId);
    const data = await khataService.getKhataSummary(customerId, req.user?.id);
    return successResponse(res, 200, "Khata summary fetched successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to fetch khata summary", error.message);
  }
};

// GET /api/khata/outstanding
// All customers with pending balance (who owes money)
export const getOutstandingBalances = async (req, res) => {
  try {
    const data = await khataService.getOutstandingBalances(req.user?.id);
    return successResponse(res, 200, `${data.length} customers with outstanding balance`, data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to fetch outstanding balances", error.message);
  }
};

// POST /api/khata/reverse/:entryId
// Body: { reason }
// Reverse a wrong entry (keeps audit trail)
export const reverseEntry = async (req, res) => {
  try {
    const entryId = parseInt(req.params.entryId);
    const { reason } = req.body;

    if (!reason || reason.trim().length < 3) {
      return errorResponse(res, 400, "A clear reason is required to reverse an entry");
    }

    const data = await khataService.reverseEntry(entryId, reason.trim(), req.user?.id);
    return successResponse(res, 201, "Entry reversed successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to reverse entry", error.message);
  }
};