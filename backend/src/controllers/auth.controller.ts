import { Request, Response, NextFunction } from "express";
import { authService } from "../services/auth.service";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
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

    // Set token as httpOnly cookie for web clients
    res.cookie("token", result.token, COOKIE_OPTIONS);

    // Return user info and token (preserves API client compatibility)
    res.status(200).json({
      status: "success",
      message: "Login successful",
      data: {
        user: result.user,
        token: result.token,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutHandler = (
  req: Request,
  res: Response
): void => {
  res.clearCookie("token", { path: "/" });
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
    // req.user is set by requireAuth middleware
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
