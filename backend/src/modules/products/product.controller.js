import * as productService from "./product.service.js";
import * as stockService from "./stock.service.js";

// Service errors are plain Errors; map the well-known messages to HTTP codes.
const statusFor = (message = "") =>
  message.includes("not found") ? 404
  : /must be|Insufficient|inactive|Cannot|non-zero|must add|must reduce/.test(message) ? 400
  : 500;
import { successResponse, errorResponse } from "../../utils/response.js";

export const getAllProducts = async (req, res) => {
  try {
    const products = await productService.getAllProducts(req.query, req.user.id);
    return successResponse(res, 200, "Products fetched successfully", products);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch products", error.message);
  }
};

export const getProductById = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid product ID");

    const product = await productService.getProductById(id, req.user.id);
    if (!product || !product.isActive) return errorResponse(res, 404, "Product not found");

    return successResponse(res, 200, "Product fetched successfully", product);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch product", error.message);
  }
};

export const searchProducts = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) {
      return errorResponse(res, 400, "Search query is required");
    }

    const products = await productService.searchProducts(q.trim(), req.user.id);
    return successResponse(res, 200, "Search results", products);
  } catch (error) {
    return errorResponse(res, 500, "Search failed", error.message);
  }
};

export const createProduct = async (req, res) => {
  try {
    const product = await productService.createProduct(req.body, req.user.id);
    return successResponse(res, 201, "Product created successfully", product);
  } catch (error) {
    return errorResponse(res, statusFor(error.message), error.message);
  }
};

export const updateProduct = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid product ID");

    const product = await productService.updateProduct(id, req.body, req.user.id);
    return successResponse(res, 200, "Product updated successfully", product);
  } catch (error) {
    return errorResponse(res, statusFor(error.message), error.message);
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid product ID");

    await productService.deleteProduct(id, req.user.id);
    return successResponse(res, 200, "Product deactivated successfully");
  } catch (error) {
    return errorResponse(res, statusFor(error.message), error.message);
  }
};

export const getLowStockProducts = async (req, res) => {
  try {
    const products = await productService.getLowStockProducts(req.user.id);
    return successResponse(res, 200, "Low stock products", products);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch low stock products", error.message);
  }
};

// POST /api/products/:id/adjust-stock   { change, reason?, note? }
export const adjustStock = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid product ID");

    const result = await stockService.adjustStock(id, req.body || {}, req.user.id);
    return successResponse(res, 201, "Stock adjusted successfully", result);
  } catch (error) {
    return errorResponse(res, statusFor(error.message), error.message);
  }
};

// GET /api/products/stock-history?productId=&page=&limit=
export const getStockHistory = async (req, res) => {
  try {
    const result = await stockService.getStockHistory(req.query, req.user.id);
    return successResponse(res, 200, "Stock history fetched successfully", result);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch stock history", error.message);
  }
};

// GET /api/products/:id/stock-history
export const getProductStockHistory = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid product ID");

    const result = await stockService.getStockHistory({ ...req.query, productId: id }, req.user.id);
    return successResponse(res, 200, "Stock history fetched successfully", result);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch stock history", error.message);
  }
};
