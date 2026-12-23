import { Router } from "express";
import * as productController from "./product.controller.js";
import { protect,adminOnly } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protect, adminOnly);

router.get("/", productController.getAllProducts);          // ?categoryId=1&search=tomato&lowStock=true
router.get("/low-stock", productController.getLowStockProducts);
router.get("/search", productController.searchProducts);   // ?q=tomato  ← used when logging sales
router.get("/stock-history", productController.getStockHistory);   // ?productId=&page=&limit=  (must stay above /:id)
router.get("/:id", productController.getProductById);
router.get("/:id/stock-history", productController.getProductStockHistory);
router.post("/:id/adjust-stock", productController.adjustStock);   // { change, reason?, note? }
router.post("/", productController.createProduct);
router.put("/:id", productController.updateProduct);
router.delete("/:id", productController.deleteProduct);

export default router;