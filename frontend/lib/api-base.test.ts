import { describe, expect, it } from "vitest";
import { getApiBase } from "./api-base";

describe("getApiBase", () => {
  it("uses the same-origin API path in production", () => {
    expect(
      getApiBase({
        NODE_ENV: "production",
        NEXT_PUBLIC_API_URL: "https://api.example.com/api",
      })
    ).toBe("/api");
  });

  it("uses the configured local API during development", () => {
    expect(
      getApiBase({
        NODE_ENV: "development",
        NEXT_PUBLIC_API_URL: "http://localhost:5001/api/",
      })
    ).toBe("http://localhost:5001/api");
  });

  it("defaults local development to the local backend", () => {
    expect(getApiBase({ NODE_ENV: "development" })).toBe("http://localhost:5001/api");
  });
});
