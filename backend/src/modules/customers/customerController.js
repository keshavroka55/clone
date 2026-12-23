import * as customerService from "./customerService.js";
import { successResponse, errorResponse } from "../../utils/response.js";

// POST /api/customers
export const createCustomer = async (req, res) => {
  try {
    const { name, phone, address } = req.body;

    if (!name || !phone) {
      return errorResponse(res, 400, "Name and phone are required");
    }

    const data = await customerService.createCustomerWithKhata({ name, phone, address, createdById: req.user?.id });
    return successResponse(res, 201, "Customer registered and khata opened successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to create customer", error.message);
  }
};

// GET /api/customers
export const getAllCustomers = async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const data = await customerService.getAllCustomers({ includeInactive }, req.user?.id);
    return successResponse(res, 200, `${data.length} customers found`, data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to fetch customers", error.message);
  }
};

// GET /api/customers/search?q=ram
export const searchCustomers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return errorResponse(res, 400, "Search query must be at least 2 characters");
    }

    const data = await customerService.searchCustomers(q.trim(), req.user?.id);
    return successResponse(res, 200, "Customers fetched successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to search customers", error.message);
  }
};

// GET /api/customers/:id
export const getCustomer = async (req, res) => {
  try {
    const customerId = parseInt(req.params.id);
    const data = await customerService.getCustomerById(customerId, req.user?.id);
    return successResponse(res, 200, "Customer fetched successfully", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to fetch customer", error.message);
  }
};

// PUT /api/customers/:id
export const updateCustomer = async (req, res) => {
  try {
    const customerId = parseInt(req.params.id);
    const { name, phone, address } = req.body;

    if (!name && !phone && !address) {
      return errorResponse(res, 400, "At least one field (name, phone, address) is required");
    }

    const data = await customerService.updateCustomer(customerId, { name, phone, address }, req.user?.id);
    return successResponse(res, 200, "Customer updated", data);
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to update customer", error.message);
  }
};

// DELETE /api/customers/:id  (soft delete)
export const deactivateCustomer = async (req, res) => {
  try {
    const customerId = parseInt(req.params.id);
    await customerService.deactivateCustomer(customerId, req.user?.id);
    return successResponse(res, 200, "Customer deactivated");
  } catch (error) {
    return errorResponse(res, error.statusCode || 500, error.message || "Failed to deactivate customer", error.message);
  }
};