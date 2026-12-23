import jwt from "jsonwebtoken";
import { errorResponse } from "../utils/response.js";
import prisma from "../prisma.js";

export const protect = async (req, res, next) => {
  try {
    // 1. Get token from Authorization header or cookie
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    const cookieToken = req.cookies?.token;
    const token = bearerToken || cookieToken;

    if (!token) {
      return errorResponse(res, 401, "Not authorized, no token");
    }

    // 2. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Check user still exists in DB
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return errorResponse(res, 401, "User no longer exists");
    }

    // 4. Attach user to request
    req.user = user;
    req.tokenExp = decoded?.exp;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return errorResponse(res, 401, "Invalid token");
    }
    if (error.name === "TokenExpiredError") {
      return errorResponse(res, 401, "Token expired, please login again");
    }
    return errorResponse(res, 500, "Server error", error.message);
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    return errorResponse(res, 403, "Access denied, admin only");
  }
  next();
};