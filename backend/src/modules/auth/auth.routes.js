import express from "express";
import { register, login, getMe, logout, changePassword } from "./authController.js";
import { protect,adminOnly } from "../../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);
router.put("/change-password", protect, changePassword);


export default router;
