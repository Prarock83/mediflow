import jwt from "jsonwebtoken";
import request from "supertest";
import { env } from "../config/env";
import { app } from "../server";
import { assessCsrf } from "./csrf.middleware";

const FRONTEND = "http://localhost:3000";

function unsignedToken(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ id: "user-1", role })).toString("base64url");
  return `${header}.${payload}.sig`;
}

describe("CSRF origin policy", () => {
  const allowedOrigins = [FRONTEND];

  it("rejects a cross-site browser request even when an allowlisted Origin is also sent", () => {
    expect(
      assessCsrf({
        method: "POST",
        origin: FRONTEND,
        secFetchSite: "cross-site",
        secFetchMode: "cors",
        secFetchDest: "empty",
        hasSessionCookie: false,
        allowedOrigins,
      })
    ).toEqual({ allowed: false, reason: "cross-site" });
  });

  it("rejects a browser state change that omits Origin", () => {
    expect(
      assessCsrf({
        method: "DELETE",
        origin: null,
        secFetchSite: "same-origin",
        secFetchMode: "cors",
        secFetchDest: "empty",
        hasSessionCookie: false,
        allowedOrigins,
      })
    ).toEqual({ allowed: false, reason: "missing-origin" });
  });

  it("allows a non-browser caller that presents no Origin and no fetch metadata", () => {
    expect(
      assessCsrf({
        method: "POST",
        origin: null,
        secFetchSite: null,
        secFetchMode: null,
        secFetchDest: null,
        hasSessionCookie: false,
        allowedOrigins,
      })
    ).toEqual({ allowed: true });
  });

  it("requires an allowed Origin when a session cookie is present and fetch metadata is absent", () => {
    expect(
      assessCsrf({
        method: "POST",
        origin: null,
        secFetchSite: null,
        secFetchMode: null,
        secFetchDest: null,
        hasSessionCookie: true,
        allowedOrigins,
      })
    ).toEqual({ allowed: false, reason: "missing-origin" });
  });

  it("does not apply the origin check to safe methods", () => {
    expect(
      assessCsrf({
        method: "GET",
        origin: "https://evil.example",
        secFetchSite: "cross-site",
        secFetchMode: "cors",
        secFetchDest: "empty",
        hasSessionCookie: false,
        allowedOrigins,
      }).allowed
    ).toBe(true);
  });
});

describe("CSRF enforcement on the API", () => {
  it.each(["post", "put", "patch", "delete"] as const)(
    "rejects a %s carrying the session cookie when Origin and Sec-Fetch are absent",
    async (method) => {
      const response = await request(app)
        [method]("/api/auth/logout")
        .set("Cookie", "token=session-value");

      expect(response.status).toBe(403);
      expect(response.body.message).toBe("Cross-site request rejected");
      expect(response.headers["set-cookie"]).toBeUndefined();
    }
  );

  it("rejects Origin: null and an origin outside the allowlist when a cookie is present", async () => {
    const opaque = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "null")
      .set("Cookie", "token=session-value");
    const invalid = await request(app)
      .delete("/api/notifications/11111111-1111-4111-8111-111111111111")
      .set("Origin", "https://evil.example")
      .set("Cookie", "token=session-value");

    expect(opaque.status).toBe(403);
    expect(invalid.status).toBe(403);
    expect(opaque.headers["set-cookie"]).toBeUndefined();
    expect(invalid.headers["set-cookie"]).toBeUndefined();
  });

  it("rejects a same-site sibling origin even with a valid session cookie", async () => {
    const response = await request(app)
      .patch("/api/admin/appointments/11111111-1111-4111-8111-111111111111/status")
      .set("Origin", "http://sibling.localhost:3000")
      .set("Sec-Fetch-Site", "same-site")
      .set("Cookie", "token=session-value")
      .send({ status: "CANCELLED" });

    expect(response.status).toBe(403);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("answers an allowed preflight without applying the state-change origin rule", async () => {
    const response = await request(app)
      .options("/api/auth/login")
      .set("Origin", FRONTEND)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(FRONTEND);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
    expect(response.headers["access-control-allow-methods"]).toContain("POST");
  });

  it("clears the session cookie for a same-origin logout", async () => {
    const response = await request(app)
      .post("/api/auth/logout")
      .set("Origin", FRONTEND)
      .set("Sec-Fetch-Site", "same-origin")
      .set("Cookie", "token=session-value");

    expect(response.status).toBe(200);
    const setCookie = response.headers["set-cookie"];
    const cookieText = Array.isArray(setCookie) ? setCookie.join(" ") : setCookie ?? "";
    expect(cookieText).toContain("token=");
    expect(cookieText.toLowerCase()).toContain("httponly");
  });

  it("rejects cross-site login and does not set a session cookie", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://evil.example")
      .set("Sec-Fetch-Site", "cross-site")
      .set("Content-Type", "application/json")
      .send({ email: "patient@example.com", password: "password123" });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Cross-site request rejected");
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("rejects cross-site logout so a SameSite=None cookie cannot be cleared", async () => {
    const response = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "https://evil.example")
      .set("Sec-Fetch-Site", "cross-site")
      .set("Cookie", "token=stolen-session");

    expect(response.status).toBe(403);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("rejects a same-site sibling and a browser request with no Origin", async () => {
    const sibling = await request(app)
      .post("/api/auth/logout")
      .set("Origin", FRONTEND)
      .set("Sec-Fetch-Site", "same-site");
    const missing = await request(app)
      .put("/api/patients/profile")
      .set("Sec-Fetch-Mode", "cors")
      .set("Sec-Fetch-Dest", "empty");

    expect(sibling.status).toBe(403);
    expect(missing.status).toBe(403);
  });

  it("accepts the configured frontend origin and still reaches request validation", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", FRONTEND)
      .set("Sec-Fetch-Site", "same-origin")
      .set("Content-Type", "application/json")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).not.toBe("Cross-site request rejected");
  });

  it("still allows a server-to-server logout with neither Origin nor fetch metadata", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(200);
    const setCookie = response.headers["set-cookie"];
    const cookieText = Array.isArray(setCookie) ? setCookie.join(" ") : setCookie ?? "";
    expect(cookieText).toContain("token=");
  });
});

describe("authentication remains enforced behind the proxy", () => {
  it("accepts a Bearer token without Origin and still verifies its signature", async () => {
    const response = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${unsignedToken("PATIENT")}`)
      .send({});

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid or expired token");
  });

  it("accepts a signed Bearer token without Origin and still enforces role", async () => {
    const token = jwt.sign(
      { id: "11111111-1111-4111-8111-111111111111", role: "PATIENT" },
      env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .patch("/api/admin/appointments/11111111-1111-4111-8111-111111111111/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "CANCELLED" });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Access forbidden: insufficient permissions");
  });

  it("rejects an unsigned token that a route gate could decode", async () => {
    const response = await request(app)
      .post("/api/appointments")
      .set("Origin", FRONTEND)
      .set("Sec-Fetch-Site", "same-origin")
      .set("Cookie", `token=${unsignedToken("ADMIN")}`)
      .send({});

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid or expired token");
  });

  it("rejects a signed patient token on an admin state change", async () => {
    const token = jwt.sign(
      { id: "11111111-1111-4111-8111-111111111111", role: "PATIENT" },
      env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .patch("/api/admin/appointments/11111111-1111-4111-8111-111111111111/status")
      .set("Origin", FRONTEND)
      .set("Sec-Fetch-Site", "same-origin")
      .set("Cookie", `token=${token}`)
      .send({ status: "CANCELLED" });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Access forbidden: insufficient permissions");
  });
});
