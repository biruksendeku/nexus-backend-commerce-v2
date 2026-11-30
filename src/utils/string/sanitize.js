/**
 * Removes HTML tags, inline event handlers and javascript: URLs, then
 * normalises whitespace. Used by the Zod validation layer.
 */
const sanitizeInput = (value) => {
  if (typeof value !== "string") return value;

  let sanitized = value.replace(/<[^>]*>/g, "");
  sanitized = sanitized.replace(/javascript:/gi, "");
  sanitized = sanitized.replace(/on\w+=/gi, "");
  sanitized = sanitized.replace(/\s+/g, " ").trim();

  return sanitized;
};

export default sanitizeInput;
