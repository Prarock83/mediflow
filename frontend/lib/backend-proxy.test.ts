import { describe, expect, it, vi } from "vitest";
import {
  buildBackendUrl,
  proxyApiRequest,
  ProxyDestinationError,
  resolveBackendOrigin,
} from "./backend-proxy";

const FRONTEND = "https://mediflow.vercel.app";

function jwt(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ role, id: "user-1" })).toString("base64url");
  return `${header}.${payload}.sig`;
}

describe("backend proxy destination", () => {
  it("uses only the configured origin and ignores any path in that setting", () => {
    const origin = resolveBackendOrigin("https://mediflow-api.onrender.com/ignored");
    const url = buildBackendUrl(["auth", "login"], "?next=https://evil.example", origin);

    expect(url.origin).toBe("https://mediflow-api.onrender.com");
    expect(url.pathname).toBe("/api/auth/login");
    expect(url.search).toBe("?next=https://evil.example");
  });

  it("rejects credentialed, non-http, and public http destinations", () => {
    expect(() => resolveBackendOrigin("https://user:pass@example.com")).toThrow(
      ProxyDestinationError
    );
    expect(() => resolveBackendOrigin("file:///tmp/api")).toThrow(ProxyDestinationError);
    expect(() => resolveBackendOrigin("http://evil.example")).toThrow(ProxyDestinationError);
  });

  it("rejects path traversal and empty paths", () => {
    const origin = resolveBackendOrigin("https://mediflow-api.onrender.com");
    expect(() => buildBackendUrl(["..", "secret"], "", origin)).toThrow(ProxyDestinationError);
    expect(() => buildBackendUrl([], "", origin)).toThrow(ProxyDestinationError);
  });
});

describe("login, session, and logout proxying", () => {
  it("forwards login to the fixed backend and returns the HttpOnly session cookie", async () => {
    const token = jwt("PATIENT");
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe("https://mediflow-api.onrender.com/api/auth/login");
      expect(init?.redirect).toBe("manual");
      const forwarded = new Headers(init?.headers);
      expect(forwarded.get("cookie")).toBeNull();
      expect(forwarded.get("origin")).toBe(FRONTEND);
      expect(forwarded.get("sec-fetch-site")).toBe("same-origin");

      const headers = new Headers();
      headers.append(
        "set-cookie",
        `token=${token}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=3600`
      );
      headers.set("content-type", "application/json");
      return new Response(JSON.stringify({ status: "success" }), { status: 200, headers });
    });

    vi.stubEnv("BACKEND_API_URL", "https://mediflow-api.onrender.com");
    const response = await proxyApiRequest(
      new Request("https://mediflow.vercel.app/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: FRONTEND,
          "sec-fetch-site": "same-origin",
        },
        body: JSON.stringify({ email: "patient@example.com", password: "secret" }),
      }),
      ["auth", "login"],
      fetchImpl
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(response.headers.get("set-cookie")).toContain("Secure");
    expect(response.headers.get("set-cookie")).toContain("SameSite=None");
    expect(response.headers.get("set-cookie")).toContain(`token=${token}`);
    vi.unstubAllEnvs();
  });

  it("forwards the session cookie on a later authenticated request", async () => {
    const token = jwt("DOCTOR");
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get("cookie")).toBe(`token=${token}`);
      return new Response(JSON.stringify({ status: "success", data: { id: "user-1" } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    vi.stubEnv("BACKEND_API_URL", "https://mediflow-api.onrender.com");
    const response = await proxyApiRequest(
      new Request("https://mediflow.vercel.app/api/auth/me", {
        headers: { cookie: `token=${token}` },
      }),
      ["auth", "me"],
      fetchImpl
    );

    expect(response.status).toBe(200);
    vi.unstubAllEnvs();
  });

  it("forwards logout and the backend's cookie-clearing header", async () => {
    const fetchImpl = vi.fn(async () => {
      const headers = new Headers();
      headers.append(
        "set-cookie",
        "token=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0"
      );
      return new Response(JSON.stringify({ status: "success" }), { status: 200, headers });
    });

    vi.stubEnv("BACKEND_API_URL", "https://mediflow-api.onrender.com");
    const response = await proxyApiRequest(
      new Request("https://mediflow.vercel.app/api/auth/logout", {
        method: "POST",
        headers: { origin: FRONTEND, "sec-fetch-site": "same-origin" },
      }),
      ["auth", "logout"],
      fetchImpl
    );

    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    vi.unstubAllEnvs();
  });
});

describe("cross-site state changes", () => {
  const endpoints: Array<{ method: string; path: string[] }> = [
    { method: "POST", path: ["auth", "login"] },
    { method: "POST", path: ["auth", "logout"] },
    { method: "PATCH", path: ["admin", "appointments", "11111111-1111-4111-8111-111111111111", "status"] },
    { method: "DELETE", path: ["notifications", "11111111-1111-4111-8111-111111111111"] },
  ];

  it.each(endpoints)("rejects $method /$path from another site before contacting the backend", async ({ method, path }) => {
    const fetchImpl = vi.fn();
    const response = await proxyApiRequest(
      new Request(`${FRONTEND}/api/${path.join("/")}`, {
        method,
        headers: {
          origin: "https://evil.example",
          "sec-fetch-site": "cross-site",
          cookie: `token=${jwt("PATIENT")}`,
        },
      }),
      path,
      fetchImpl
    );

    expect(response.status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      message: "Cross-site request rejected",
    });
  });

  it("rejects a browser request that omits Origin", async () => {
    const fetchImpl = vi.fn();
    const response = await proxyApiRequest(
      new Request(`${FRONTEND}/api/auth/logout`, {
        method: "POST",
        headers: { "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors" },
      }),
      ["auth", "logout"],
      fetchImpl
    );

    expect(response.status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "rejects a cookie-authenticated %s with no Origin and no Sec-Fetch headers",
    async (method) => {
      const fetchImpl = vi.fn();
      const response = await proxyApiRequest(
        new Request(`${FRONTEND}/api/auth/logout`, {
          method,
          headers: { cookie: "token=session-value" },
        }),
        ["auth", "logout"],
        fetchImpl
      );

      expect(response.status).toBe(403);
      expect(fetchImpl).not.toHaveBeenCalled();
    }
  );

  it("rejects Origin: null and an unexpected origin before forwarding the cookie", async () => {
    const fetchImpl = vi.fn();
    const opaque = await proxyApiRequest(
      new Request(`${FRONTEND}/api/auth/logout`, {
        method: "POST",
        headers: { origin: "null", cookie: "token=session-value" },
      }),
      ["auth", "logout"],
      fetchImpl
    );
    const invalid = await proxyApiRequest(
      new Request(`${FRONTEND}/api/patients/profile`, {
        method: "PUT",
        headers: { origin: "https://sibling.example", cookie: "token=session-value" },
      }),
      ["patients", "profile"],
      fetchImpl
    );

    expect(opaque.status).toBe(403);
    expect(invalid.status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("forwards a same-origin cookie mutation and leaves preflight requests unblocked", async () => {
    const fetchImpl = vi.fn(async () => {
      const headers = new Headers();
      headers.append("set-cookie", "token=; HttpOnly; Secure; Path=/; Max-Age=0");
      return new Response(JSON.stringify({ status: "success" }), { status: 200, headers });
    });
    vi.stubEnv("BACKEND_API_URL", "https://mediflow-api.onrender.com");

    const logout = await proxyApiRequest(
      new Request(`${FRONTEND}/api/auth/logout`, {
        method: "POST",
        headers: {
          origin: FRONTEND,
          "sec-fetch-site": "same-origin",
          cookie: "token=session-value",
        },
      }),
      ["auth", "logout"],
      fetchImpl
    );
    const preflight = await proxyApiRequest(
      new Request(`${FRONTEND}/api/auth/login`, { method: "OPTIONS" }),
      ["auth", "login"],
      fetchImpl
    );

    expect(logout.status).toBe(200);
    expect(logout.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(preflight.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    vi.unstubAllEnvs();
  });

  it("keeps the backend destination fixed when the browser origin is allowed", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubEnv("BACKEND_API_URL", "https://mediflow-api.onrender.com");

    await proxyApiRequest(
      new Request(`${FRONTEND}/api/auth/logout`, {
        method: "POST",
        headers: { origin: FRONTEND, "sec-fetch-site": "same-origin" },
      }),
      ["auth", "logout"],
      fetchImpl
    );

    const invocation = fetchImpl.mock.calls as unknown as Array<[RequestInfo | URL]>;
    expect(String(invocation[0][0])).toBe(
      "https://mediflow-api.onrender.com/api/auth/logout"
    );
    vi.unstubAllEnvs();
  });
});
