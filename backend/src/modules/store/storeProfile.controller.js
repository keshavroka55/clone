import * as storeProfileService from "./storeProfile.service.js";
import { successResponse, errorResponse } from "../../utils/response.js";

export const getMyStoreProfile = async (req, res) => {
  try {
    const profile = await storeProfileService.getMyStoreProfile(req.user.id);
    return successResponse(res, 200, "Store profile fetched successfully", profile);
  } catch (error) {
    return errorResponse(res, 500, "Failed to fetch store profile", error.message);
  }
};

export const upsertMyStoreProfile = async (req, res) => {
  try {
    const profile = await storeProfileService.upsertMyStoreProfile(req.user.id, req.body);
    return successResponse(res, 200, "Store profile saved successfully", profile);
  } catch (error) {
    const status = error.message.includes("required") ? 400 : 500;
    return errorResponse(res, status, error.message);
  }
};
