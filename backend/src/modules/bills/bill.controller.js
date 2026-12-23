import * as billService from "./bill.service.js";
import { successResponse, errorResponse } from "../../utils/response.js";

export const createBill = async (req, res) => {
  try {
    const bill = await billService.createBill(req.body, req.user.id);
    return successResponse(res, 201, "Bill created successfully", bill);
  } catch (error) {
    const status = /selected products are unavailable|Invalid product selected/.test(error.message) ? 400 : 500;
    return errorResponse(res, status, status === 400 ? error.message : "Failed to create bill", error.message);
  }
};

export const getAllBills = async (req, res) => {
  try {
    const result = await billService.getAllBills(req.query, req.user.id);
    return successResponse(res, 200, "Bills fetched successfully", result);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch bills", error.message);
  }
};

export const getBillById = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid bill ID");

    const bill = await billService.getBillById(id, req.user.id);
    return successResponse(res, 200, "Bill fetched successfully", bill);
  } catch (error) {
    // P2025 = Prisma "record not found" (findFirstOrThrow); the message text varies by version
    const status = error.code === "P2025" || error.message.includes("No Bill") ? 404 : 500;
    return errorResponse(res, status, status === 404 ? "Bill not found" : "Failed to fetch bill", error.message);
  }
};

export const updateBill = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid bill ID");

    const bill = await billService.updateBill(id, req.body, req.user.id);
    return successResponse(res, 200, "Bill updated successfully", bill);
  } catch (error) {
    const status = error.message.includes("Record to update not found")
      ? 404
      : /selected products are unavailable|Invalid product selected/.test(error.message)
        ? 400
        : 500;
    const message = status === 404 ? "Bill not found" : status === 400 ? error.message : "Failed to update bill";
    return errorResponse(res, status, message, error.message);
  }
};

export const deleteBill = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid bill ID");

    await billService.deleteBill(id, req.user.id);
    return successResponse(res, 200, "Bill deleted successfully");
  } catch (error) {
    const status = error.message.includes("Record to delete does not exist") ? 404 : 500;
    return errorResponse(res, status, status === 404 ? "Bill not found" : "Failed to delete bill", error.message);
  }
};

export const getSummary = async (req, res) => {
  try {
    const summary = await billService.getSummary(req.user.id);
    return successResponse(res, 200, "Bill summary fetched successfully", summary);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch bill summary", error.message);
  }
};