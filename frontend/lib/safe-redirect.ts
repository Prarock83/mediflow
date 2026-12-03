const ROLE_PREFIXES = {
  PATIENT: [
    "/dashboard",
    "/doctors",
    "/appointments",
    "/medical-records",
    "/prescriptions",
    "/notifications",
    "/profile",
    "/settings",
  ],
  DOCTOR: ["/doctor"],
  ADMIN: ["/admin"],
} as const;

const ROLE_DEFAULTS = {
  PATIENT: "/dashboard",
  DOCTOR: "/doctor/dashboard",
  ADMIN: "/admin/dashboard",
} as const;

type AppRole = keyof typeof ROLE_DEFAULTS;

function appRole(role: string | undefined): AppRole {
  if (role === "DOCTOR" || role === "ADMIN") return role;
  return "PATIENT";
}

export function isSafeInternalPath(value: string | null | undefined): value is string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return false;
  }
  if (value.includes("\\") || value.includes("://")) return false;

  const pathOnly = value.split(/[?#]/)[0];
  return !pathOnly.split("/").includes("..");
}

/**
 * Returns a same-application path for the signed-in role.
 * External, protocol-relative, and cross-role targets fall back to that role's home.
 */
export function safeRolePath(role: string | undefined, rawNext: string | null): string {
  const normalized = appRole(role);
  const fallback = ROLE_DEFAULTS[normalized];
  if (!isSafeInternalPath(rawNext)) return fallback;

  const pathOnly = rawNext.split(/[?#]/)[0];
  const allowed = ROLE_PREFIXES[normalized].some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
  );

  return allowed ? rawNext : fallback;
}
