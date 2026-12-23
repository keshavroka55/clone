import { body, validationResult } from "express-validator";
import { errorResponse } from "../../utils/response.js";

export const createBillValidator = [
  body("customerName").trim().notEmpty().withMessage("Customer name is required"),
  body("saleDate").isISO8601().withMessage("Valid date required"),
  body("paidAmount").optional().isFloat({ min: 0 }).withMessage("Paid amount must be >= 0"),
  body("items").isArray({ min: 1 }).withMessage("At least one item required"),
  body("items.*.description").notEmpty().withMessage("Item description required"),
  body("items.*.productId")
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage("Selected product must be a valid product ID"),
  body("items.*.quantity").isFloat({ gt: 0 }).withMessage("Quantity must be > 0"),
  body("items.*.rate").isFloat({ gt: 0 }).withMessage("Rate must be > 0"),
];

export const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return errorResponse(
      res,
      400,
      "Validation failed",
      result.array().map((e) => e.msg)
    );
  }
  next();
};