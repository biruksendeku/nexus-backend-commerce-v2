import { AppError } from "./errors.js";
import { getClientIp } from "./http.js";

/**
 * Lightweight in-process rate limiter.
 *
 * The Express version used express-rate-limit. In a Next.js deployment you
 * would normally put a shared limiter (Redis/Upstash) in front of the app, but
 * this keeps the same protection for single-instance deployments and local
 * development without adding an external service.
 */
const buckets = new Map();

const isProduction = process.env.NODE_ENV === "production";

const LIMITERS = {
  api: () => ({
    windowMs: Number(process.env.API_RATE_LIMITER_TIME || 15) * 60 * 1000,
    max: isProduction ? 60 : 100,
    message: "Too many API requests. Please try again later.",
  }),
  auth: () => ({
    windowMs: Number(process.env.AUTH_RATE_LIMITER_TIME || 15) * 60 * 1000,
    max: isProduction ? 25 : 50,
    message: "Too many authentication attempts. Please try again later.",
  }),
  public: () => ({
    windowMs: Number(process.env.PUBLIC_RATE_LIMITER_TIME || 1) * 60 * 1000,
    max: isProduction ? 100 : 500,
    message: "Too many requests. Please slow down.",
  }),
};

export async function enforceRateLimit(request, type = "api") {
  const configFactory = LIMITERS[type] || LIMITERS.api;
  const config = configFactory();
  const key = `${type}:${getClientIp(request)}`;
  const now = Date.now();

  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + config.windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;

  // Opportunistic cleanup to keep the map from growing forever.
  if (buckets.size > 10_000) {
    for (const [bucketKey, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  if (bucket.count > config.max) {
    const error = new AppError(config.message, 429);
    error.retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
    throw error;
  }
}
