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

const router = Router();

// POST /api/auth/register
router.post("/register", validate(registerSchema, "body"), registerHandler);

// POST /api/auth/login — sets httpOnly cookie
router.post("/login", validate(loginSchema, "body"), loginHandler);

// POST /api/auth/logout — clears httpOnly cookie
router.post("/logout", logoutHandler);

// GET /api/auth/me — returns current user identity (requires valid session)
router.get("/me", requireAuth, getMeHandler);

export default router;
