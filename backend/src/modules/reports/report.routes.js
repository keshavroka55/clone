import { Router } from "express";
import * as reportController from "./report.controller.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protect, adminOnly);

router.get("/overview", reportController.getOverview);  // today / week / month, low stock, dues, best sellers

export default router;
