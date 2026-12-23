import { Router } from "express";
import * as categoryController from "./category.controller.js";
import { protect,adminOnly } from "../../middleware/auth.middleware.js";

const router = Router();

// All category routes are admin only
router.use(protect, adminOnly);

router.get("/", categoryController.getAllCategories);
router.get("/:id", categoryController.getCategoryById);
router.post("/", categoryController.createCategory);
router.put("/:id", categoryController.updateCategory);
router.delete("/:id", categoryController.deleteCategory);

export default router;