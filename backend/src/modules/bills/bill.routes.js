import { Router } from "express";
import * as billController from "./bill.controller.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";
import { createBillValidator, validateRequest } from "./bill.validator.js";

const router = Router();

router.use(protect, adminOnly);

router.get("/summary", billController.getSummary);
router.get("/", billController.getAllBills);
router.get("/:id", billController.getBillById);
router.post("/", createBillValidator, validateRequest, billController.createBill);
router.put("/:id", createBillValidator, validateRequest, billController.updateBill);
router.delete("/:id", billController.deleteBill);

export default router;