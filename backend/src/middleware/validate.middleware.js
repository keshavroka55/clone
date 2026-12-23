import { errorResponse } from "../utils/response.js";

export const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const messages = error.details.map((d) => d.message);
    return errorResponse(res, 400, "Validation failed", messages);
  }
  next();
};