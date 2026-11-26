import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PATIENT_ROUTES = [
  "/dashboard",
  "/doctors",
  "/appointments",
  "/medical-records",
  "/prescriptions",
  "/notifications",
  "/profile",
  "/settings",
];

const DOCTOR_ROUTES = ["/doctor"];
const ADMIN_ROUTES = ["/admin"];

function decodeTokenRole(token?: string): string | null {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));
    return typeof payload?.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

function getDefaultRouteForRole(role: string | null): string {
  if (role === "DOCTOR") return "/doctor/dashboard";
  if (role === "ADMIN") return "/admin/dashboard";
  return "/dashboard";
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;
  const role = decodeTokenRole(token);

  const isAdminRoute = ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isDoctorRoute = DOCTOR_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isPatientRoute = PATIENT_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // Unauthenticated access to any protected route -> /login?next=...
  if ((isAdminRoute || isDoctorRoute || isPatientRoute) && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Reject cross-role access at the routing layer
  if (token && role) {
    if (isAdminRoute && role !== "ADMIN") {
      return NextResponse.redirect(new URL(getDefaultRouteForRole(role), request.url));
    }
    if (isDoctorRoute && role !== "DOCTOR") {
      return NextResponse.redirect(new URL(getDefaultRouteForRole(role), request.url));
    }
    if (isPatientRoute && role !== "PATIENT") {
      return NextResponse.redirect(new URL(getDefaultRouteForRole(role), request.url));
    }
  }

  // Authenticated user visiting /login -> redirect to role-appropriate dashboard
  if (pathname === "/login" && token) {
    return NextResponse.redirect(new URL(getDefaultRouteForRole(role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/doctors/:path*",
    "/appointments/:path*",
    "/medical-records/:path*",
    "/prescriptions/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/doctor/:path*",
    "/admin/:path*",
    "/login",
  ],
};
