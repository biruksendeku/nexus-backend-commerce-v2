import { z } from "zod";

import sanitizeInput from "../utils/string/sanitize.js";
import { ValidationError } from "./errors.js";

/**
 * Sanitising string primitive used by the validation schemas.
 */
export const sanitizedString = z
  .string()
  .transform((value) => sanitizeInput(value));

export const trimmedString = z.string().trim();

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Invalid email address")
  .transform((value) => sanitizeInput(value).toLowerCase());

export const passwordSchema = z
  .string()
  .trim()
  .min(1, "Password is required")
  .min(8, "Password must be between 8-50 characters")
  .max(50, "Password must be between 8-50 characters")
  .regex(/^(?=.*[A-Za-z])(?=.*\d)/, "Password must contain at least one letter and one number");

export const mongoIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB id format");

export const tokenSchema = z
  .string()
  .trim()
  .min(1, "Token is required")
  .regex(/^[A-Za-z0-9-_]+$/, "Token contains invalid characters");

/**
 * Validate data with a Zod schema and throw a single ValidationError that
 * mirrors the old express-validator response shape:
 *   { success: false, message: "Validation failed", errors: { field: [msg] } }
 */
export function validate(schema, data) {
  const result = schema.safeParse(data ?? {});

  if (result.success) {
    return result.data;
  }

  const errors = {};

  for (const issue of result.error.issues) {
    const field = issue.path.length ? issue.path.join(".") : "general";
    errors[field] = errors[field] || [];
    errors[field].push(issue.message);
  }

  throw new ValidationError(errors);
}

export { z };
