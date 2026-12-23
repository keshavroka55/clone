import { Router } from "express";
import * as storeProfileController from "./storeProfile.controller.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protect, adminOnly);
router.get("/me", storeProfileController.getMyStoreProfile);
router.put("/me", storeProfileController.upsertMyStoreProfile);

export default router;
