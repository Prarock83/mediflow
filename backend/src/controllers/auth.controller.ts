import { Request, Response, NextFunction } from "express";
import { authService } from "../services/auth.service";
import { env } from "../config/env";

const IS_SECURE_COOKIE =
  env.NODE_ENV === "production" || env.COOKIE_SAME_SITE === "none";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: IS_SECURE_COOKIE,
  sameSite: env.COOKIE_SAME_SITE,
  maxAge: 60 * 60 * 1000, // 1 hour in ms
  path: "/",
};

export const registerHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await authService.registerUser(req.body);

    res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const loginHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await authService.loginUser(req.body);

    // Set JWT strictly in httpOnly cookie — never expose token in JSON response body
    res.cookie("token", result.token, COOKIE_OPTIONS);

    res.status(200).json({
      status: "success",
      message: "Login successful",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutHandler = (
  _req: Request,
  res: Response
): void => {
  res.clearCookie("token", {
    path: "/",
    httpOnly: true,
    secure: IS_SECURE_COOKIE,
    sameSite: env.COOKIE_SAME_SITE,
  });
  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
};

export const getMeHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: "error", message: "Not authenticated" });
      return;
    }
    res.status(200).json({
      status: "success",
      data: {
        id: req.user.id,
        role: req.user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
