import * as categoryService from "./category.service.js";
import { successResponse, errorResponse } from "../../utils/response.js";

export const getAllCategories = async (req, res) => {
  try {
    const categories = await categoryService.getAllCategories(req.user.id);
    return successResponse(res, 200, "Categories fetched successfully", categories);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch categories", error.message);
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid category ID");

    const category = await categoryService.getCategoryById(id, req.user.id);
    if (!category) return errorResponse(res, 404, "Category not found");

    return successResponse(res, 200, "Category fetched successfully", category);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch category", error.message);
  }
};

export const createCategory = async (req, res) => {
  try {
    const category = await categoryService.createCategory(req.body, req.user.id);
    return successResponse(res, 201, "Category created successfully", category);
  } catch (error) {
    const status = error.message.includes("already exists") ? 409 : 500;
    return errorResponse(res, status, error.message);
  }
};

export const updateCategory = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid category ID");

    const category = await categoryService.updateCategory(id, req.body, req.user.id);
    return successResponse(res, 200, "Category updated successfully", category);
  } catch (error) {
    const status = error.message.includes("not found") ? 404
      : error.message.includes("already exists") ? 409 : 500;
    return errorResponse(res, status, error.message);
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return errorResponse(res, 400, "Invalid category ID");

    await categoryService.deleteCategory(id, req.user.id);
    return successResponse(res, 200, "Category deactivated successfully");
  } catch (error) {
    const status = error.message.includes("not found") ? 404
      : error.message.includes("Cannot delete") ? 400 : 500;
    return errorResponse(res, status, error.message);
  }
};