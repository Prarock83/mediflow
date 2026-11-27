import express from "express";
import request from "supertest";
import {
  parseCorsOrigins,
  parseTrustProxy,
  parseSameSite,
} from "../config/env";
import { createAuthRateLimiter } from "./rate-limit.middleware";
import { app } from "../server";

describe("Release Security Hardening", () => {
  describe("CORS Origin Parsing & Normalization", () => {
    it("defaults to http://localhost:3000 when CORS_ORIGIN is empty", () => {
      expect(parseCorsOrigins(undefined)).toEqual(["http://localhost:3000"]);
      expect(parseCorsOrigins("   ")).toEqual(["http://localhost:3000"]);
    });

    it("parses multiple comma-separated origins and strips trailing slashes", () => {
      expect(
        parseCorsOrigins("https://mediflow.vercel.app/, http://localhost:3000/ ")
      ).toEqual(["https://mediflow.vercel.app", "http://localhost:3000"]);
    });

    it("throws on malformed or non-http(s) origins", () => {
      expect(() => parseCorsOrigins("not-a-url")).toThrow(/Invalid CORS origin/);
      expect(() => parseCorsOrigins("ftp://example.com")).toThrow(
        /Unsupported protocol/
      );
    });
  });

  describe("Proxy Trust & SameSite Parsing", () => {
    it("parses trust proxy values accurately", () => {
      expect(parseTrustProxy(undefined, "development")).toBe(false);
      expect(parseTrustProxy(undefined, "production")).toBe(1);
      expect(parseTrustProxy("1", "production")).toBe(1);
      expect(parseTrustProxy("true", "production")).toBe(true);
      expect(parseTrustProxy("false", "production")).toBe(false);
    });

    it("parses SameSite policies and rejects invalid values", () => {
      expect(parseSameSite(undefined, "development")).toBe("lax");
      expect(parseSameSite(undefined, "production")).toBe("none");
      expect(parseSameSite("strict", "production")).toBe("strict");
      expect(() => parseSameSite("invalid", "production")).toThrow(
        /Invalid COOKIE_SAME_SITE/
      );
    });
  });

  describe("Express CORS, Helmet Headers & Health Bypass", () => {
    it("allows requests without an Origin header (e.g. health checks)", async () => {
      const res = await request(app).get("/api/health");
      expect(res.status).toBe(200);
      // Helmet headers present
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
      expect(res.headers["x-frame-options"]).toBe("SAMEORIGIN");
    });

    it("allows configured Origin with credentials", async () => {
      const res = await request(app)
        .get("/api/health")
        .set("Origin", "http://localhost:3000");
      expect(res.status).toBe(200);
      expect(res.headers["access-control-allow-origin"]).toBe(
        "http://localhost:3000"
      );
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
    });

    it("rejects unapproved browser origins with HTTP 403", async () => {
      const res = await request(app)
        .get("/api/health")
        .set("Origin", "https://evil.example.com");
      expect(res.status).toBe(403);
      expect(res.body.status).toBe("error");
      expect(res.body.message).toBe("Not allowed by CORS");
    });
  });

  describe("Auth Rate Limiter", () => {
    it("returns HTTP 429 with sanitized JSON message after exceeding max attempts", async () => {
      const testApp = express();
      testApp.set("trust proxy", 1);
      const limiter = createAuthRateLimiter(3, 60_000);
      testApp.post("/login", limiter, (_req, res) => {
        res.status(200).json({ status: "success" });
      });

      for (let i = 0; i < 3; i++) {
        const okRes = await request(testApp)
          .post("/login")
          .set("X-Forwarded-For", "203.0.113.10");
        expect(okRes.status).toBe(200);
      }

      const blockedRes = await request(testApp)
        .post("/login")
        .set("X-Forwarded-For", "203.0.113.10");
      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body).toEqual({
        status: "error",
        message: "Too many authentication attempts. Please try again later.",
      });

      // Distinct client IP behind proxy is NOT grouped together
      const otherIpRes = await request(testApp)
        .post("/login")
        .set("X-Forwarded-For", "203.0.113.11");
      expect(otherIpRes.status).toBe(200);
    });
  });
});
