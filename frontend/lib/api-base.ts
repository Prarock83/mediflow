type ApiEnv = {
  NODE_ENV?: string;
  NEXT_PUBLIC_API_URL?: string;
};

/**
 * Browser-facing API base.
 * Production always uses the same-origin /api path so the session cookie is
 * stored for the Vercel host. Local development can target the API directly.
 */
export function getApiBase(env: ApiEnv = process.env): string {
  if (env.NODE_ENV === "production") {
    return "/api";
  }

  const configured = env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  return configured || "http://localhost:5001/api";
}
