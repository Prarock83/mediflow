import rateLimit from "express-rate-limit";
import { env } from "../config/env";

/**
 * Creates a strict rate limiter for authentication endpoints (login/register).
 * Uses Express trust proxy settings so client IPs are resolved accurately behind reverse proxies.
 */
export function createAuthRateLimiter(
  maxRequests = env.NODE_ENV === "test" ? 100 : 20,
  windowMs = 15 * 60 * 1000
) {
  return rateLimit({
    windowMs,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      status: "error",
      message: "Too many authentication attempts. Please try again later.",
    },
  });
}

export const authRateLimiter = createAuthRateLimiter();
