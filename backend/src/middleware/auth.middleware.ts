import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { env } from "../config/env";

export interface AuthUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Express middleware to authenticate requests via JWT.
 * Accepts token from:
 *  1. httpOnly cookie named "token" (preferred, set by login endpoint)
 *  2. Authorization: Bearer <token> header (backward-compatible)
 * Attaches the authenticated user (id and role) to `req.user`.
 */
export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // 1. Try httpOnly cookie first
  let token: string | undefined = req.cookies?.token;

  // 2. Fall back to Authorization header
  const authHeader = req.headers?.authorization;
  if (!token && authHeader) {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && parts[0] === "Bearer" && parts[1].trim()) {
      token = parts[1].trim();
    } else {
      res.status(401).json({
        status: "error",
        message: "Invalid authorization format. Expected 'Bearer <token>'",
      });
      return;
    }
  }

  if (!token) {
    res.status(401).json({
      status: "error",
      message: "Authorization header is missing",
    });
    return;
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (error) {
    res.status(401).json({
      status: "error",
      message: "Invalid or expired token",
    });
    return;
  }

  if (typeof decoded !== "object" || decoded === null || Array.isArray(decoded)) {
    res.status(401).json({
      status: "error",
      message: "Invalid token payload",
    });
    return;
  }

  const payload = decoded as Record<string, unknown>;

  const isValidId = typeof payload.id === "string" && payload.id.trim().length > 0;
  const isValidRole =
    typeof payload.role === "string" &&
    Object.values(UserRole).includes(payload.role as UserRole);

  if (!isValidId || !isValidRole) {
    res.status(401).json({
      status: "error",
      message: "Invalid token payload",
    });
    return;
  }

  req.user = {
    id: payload.id as string,
    role: payload.role as UserRole,
  };

  next();
};
