import { Router } from "express";
import * as khataController from "./khataController.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protect, adminOnly);

router.get("/outstanding", khataController.getOutstandingBalances);              // GET  /api/khata/outstanding
router.get("/customer/:customerId", khataController.getKhata);                   // GET  /api/khata/customer/:id
router.get("/customer/:customerId/summary", khataController.getKhataSummary);    // GET  /api/khata/customer/:id/summary
router.post("/credit", khataController.addCreditEntry);                          // POST /api/khata/credit
router.post("/payment", khataController.addPayment);                             // POST /api/khata/payment
router.post("/reverse/:entryId", khataController.reverseEntry);                  // POST /api/khata/reverse/:entryId

export default router;