import { Router } from "express";
import {
  registerHandler,
  loginHandler,
  logoutHandler,
  getMeHandler,
} from "../controllers/auth.controller";
import { validate } from "../middleware/validate.middleware";
import { registerSchema, loginSchema } from "../schemas/auth.schema";
import { requireAuth } from "../middleware/auth.middleware";
import { authRateLimiter } from "../middleware/rate-limit.middleware";

const router = Router();

// POST /api/auth/register
router.post("/register", authRateLimiter, validate(registerSchema, "body"), registerHandler);

// POST /api/auth/login — sets httpOnly cookie
router.post("/login", authRateLimiter, validate(loginSchema, "body"), loginHandler);

// POST /api/auth/logout — clears httpOnly cookie
router.post("/logout", logoutHandler);

// GET /api/auth/me — returns current user identity (requires valid session)
router.get("/me", requireAuth, getMeHandler);

export default router;
