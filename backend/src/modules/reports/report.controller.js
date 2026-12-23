import * as reportService from "./report.service.js";
import { successResponse, errorResponse } from "../../utils/response.js";

// GET /api/reports/overview
export const getOverview = async (req, res) => {
  try {
    const data = await reportService.getOverview(req.user.id);
    return successResponse(res, 200, "Overview fetched successfully", data);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch overview", error.message);
  }
};
