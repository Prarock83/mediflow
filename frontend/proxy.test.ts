import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

function jwt(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ role, id: "user-1" })).toString("base64url");
  return `${header}.${payload}.sig`;
}

function request(pathname: string, token?: string): NextRequest {
  const headers = new Headers();
  if (token) headers.set("cookie", `token=${token}`);
  return new NextRequest(new URL(pathname, "https://mediflow.vercel.app"), { headers });
}

describe("protected routes", () => {
  it("redirects an anonymous patient route to login and preserves an internal next path", () => {
    const response = proxy(request("/dashboard"));

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") || "");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/dashboard");
  });

  it("recognizes a session cookie set for the frontend host", () => {
    const response = proxy(request("/dashboard", jwt("PATIENT")));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("keeps a patient out of the admin portal", () => {
    const response = proxy(request("/admin/users", jwt("PATIENT")));
    const location = new URL(response.headers.get("location") || "");

    expect(location.pathname).toBe("/dashboard");
  });

  it("keeps a doctor inside the doctor portal", () => {
    const response = proxy(request("/doctor/appointments", jwt("DOCTOR")));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("sends an authenticated visitor away from the login page", () => {
    const response = proxy(request("/login", jwt("ADMIN")));
    const location = new URL(response.headers.get("location") || "");

    expect(location.pathname).toBe("/admin/dashboard");
  });
});
