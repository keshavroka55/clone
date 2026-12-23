import { Router } from "express";
import * as customerController from "./customerController.js";
import { protect, adminOnly } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protect, adminOnly);

// Search must come BEFORE /:id so Express doesn't treat "search" as an id
router.get("/search", customerController.searchCustomers);       // GET /api/customers/search?q=...
router.get("/", customerController.getAllCustomers);             // GET /api/customers
router.post("/", customerController.createCustomer);             // POST /api/customers
router.get("/:id", customerController.getCustomer);              // GET /api/customers/:id
router.put("/:id", customerController.updateCustomer);           // PUT /api/customers/:id
router.delete("/:id", customerController.deactivateCustomer);    // DELETE /api/customers/:id

export default router;