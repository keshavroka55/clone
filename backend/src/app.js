import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import oauthRoutes from "./modules/auth/oauth.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import { config } from "./config/config.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import productRoutes from "./modules/products/product.routes.js";
import billRoutes from "./modules/bills/bill.routes.js";
import storeProfileRoutes from "./modules/store/storeProfile.routes.js";
import customerRoutes from "./modules/customers/customerRoutes.js";
import khataRoutes from "./modules/khata/khataRoutes.js";
import reportRoutes from "./modules/reports/report.routes.js";



const app = express();
// Trust proxy (required for Nginx reverse proxy)
app.set("trust proxy", 1);


app.use(express.json());

app.use(cookieParser());

app.use(cors(
    {
        origin: config.CLIENT_URL || "http://localhost:3000",
        credentials: true,
    }
));

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});


app.use("/api/auth", authRoutes);
app.use("/api/auth", oauthRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/store-profile", storeProfileRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/khata", khataRoutes);
app.use("/api/reports", reportRoutes);




// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Something went wrong" });
});

export default app;
