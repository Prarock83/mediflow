import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export type CsrfRejection = "cross-site" | "missing-origin" | "invalid-origin";

export type CsrfAssessment =
  | { allowed: true }
  | { allowed: false; reason: CsrfRejection };

export interface CsrfRequest {
  method: string;
  origin: string | null;
  secFetchSite: string | null;
  secFetchMode: string | null;
  secFetchDest: string | null;
  hasSessionCookie: boolean;
  allowedOrigins: readonly string[];
}

/**
 * Returns the canonical scheme-host-port form of an Origin value.
 * Credentials, paths, queries, and the opaque "null" origin are rejected.
 */
export function canonicalOrigin(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.username || url.password) return null;
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.pathname !== "/" || url.search || url.hash) return null;

  const withoutTrailingSlash = trimmed.replace(/\/+$/, "");
  if (trimmed !== url.origin && withoutTrailingSlash !== url.origin) return null;
  return url.origin;
}

function headerPresent(value: string | null): boolean {
  return value !== null && value.trim() !== "";
}

function browserRequest(request: CsrfRequest): boolean {
  return (
    headerPresent(request.secFetchSite) ||
    headerPresent(request.secFetchMode) ||
    headerPresent(request.secFetchDest)
  );
}

/**
 * A session cookie on POST, PUT, PATCH, or DELETE requires an allowed Origin.
 * Sec-Fetch-Site is an additional check. Callers without that cookie, including
 * Authorization: Bearer integrations, may omit Origin and fetch metadata.
 */
export function hasSessionCookie(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) return false;

  return cookieHeader.split(";").some((part) => {
    const separator = part.indexOf("=");
    if (separator === -1) return false;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    return name === "token" && value.length > 0;
  });
}

export function assessCsrf(request: CsrfRequest): CsrfAssessment {
  if (!UNSAFE_METHODS.has(request.method.toUpperCase())) {
    return { allowed: true };
  }

  if (headerPresent(request.secFetchSite) && request.secFetchSite!.trim().toLowerCase() !== "same-origin") {
    return { allowed: false, reason: "cross-site" };
  }

  if (!headerPresent(request.origin)) {
    return browserRequest(request) || request.hasSessionCookie
      ? { allowed: false, reason: "missing-origin" }
      : { allowed: true };
  }

  const origin = canonicalOrigin(request.origin!);
  const allowed = new Set(
    request.allowedOrigins
      .map((candidate) => canonicalOrigin(candidate))
      .filter((candidate): candidate is string => candidate !== null)
  );

  if (!origin || !allowed.has(origin)) {
    return { allowed: false, reason: "invalid-origin" };
  }

  return { allowed: true };
}

export function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  const assessment = assessCsrf({
    method: req.method,
    origin: req.get("origin") ?? null,
    secFetchSite: req.get("sec-fetch-site") ?? null,
    secFetchMode: req.get("sec-fetch-mode") ?? null,
    secFetchDest: req.get("sec-fetch-dest") ?? null,
    hasSessionCookie: hasSessionCookie(req.get("cookie")),
    allowedOrigins: env.CORS_ORIGINS,
  });

  if (!assessment.allowed) {
    res.status(403).json({
      status: "error",
      message: "Cross-site request rejected",
    });
    return;
  }

  next();
}
