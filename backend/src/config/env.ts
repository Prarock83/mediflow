import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

export type SameSitePolicy = "strict" | "lax" | "none";

export interface EnvConfig {
  PORT: number;
  DATABASE_URL: string;
  NODE_ENV: string;
  JWT_SECRET: string;
  CORS_ORIGINS: string[];
  TRUST_PROXY: boolean | number | string;
  COOKIE_SAME_SITE: SameSitePolicy;
}

/**
 * Parses and normalizes comma-separated CORS origins.
 * Validates each origin is a valid http/https URL and strips trailing slashes.
 */
export function parseCorsOrigins(rawOrigin?: string): string[] {
  const source =
    rawOrigin && rawOrigin.trim() !== "" ? rawOrigin : "http://localhost:3000";

  const origins = source
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error(
      "Configuration error: 'CORS_ORIGIN' must contain at least one valid origin."
    );
  }

  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(
        `Configuration error: Invalid CORS origin '${origin}'. Expected full URL (e.g. https://app.example.com).`
      );
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(
        `Configuration error: Unsupported protocol in CORS origin '${origin}'. Expected http or https.`
      );
    }
  }

  return Array.from(new Set(origins));
}

export function parseTrustProxy(
  rawTrustProxy?: string,
  nodeEnv = "development"
): boolean | number | string {
  if (!rawTrustProxy || rawTrustProxy.trim() === "") {
    return nodeEnv === "production" ? 1 : false;
  }
  const trimmed = rawTrustProxy.trim().toLowerCase();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  const asNum = Number(trimmed);
  if (Number.isInteger(asNum) && asNum >= 0) return asNum;
  return rawTrustProxy.trim();
}

export function parseSameSite(
  rawSameSite?: string,
  nodeEnv = "development"
): SameSitePolicy {
  if (!rawSameSite || rawSameSite.trim() === "") {
    return nodeEnv === "production" ? "none" : "lax";
  }
  const normalized = rawSameSite.trim().toLowerCase();
  if (normalized === "strict" || normalized === "lax" || normalized === "none") {
    return normalized;
  }
  throw new Error(
    `Configuration error: Invalid COOKIE_SAME_SITE '${rawSameSite}'. Expected strict, lax, or none.`
  );
}

/**
 * Validates and returns runtime environment configuration.
 * Throws a sanitized error if required variables are missing or invalid.
 */
function validateEnv(): EnvConfig {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl || databaseUrl.trim() === "") {
    console.error(
      "[ConfigError]: Missing required environment variable 'DATABASE_URL'."
    );
    throw new Error(
      "Configuration error: Missing required environment variable 'DATABASE_URL'."
    );
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.trim() === "") {
    console.error(
      "[ConfigError]: Missing required environment variable 'JWT_SECRET'."
    );
    throw new Error(
      "Configuration error: Missing required environment variable 'JWT_SECRET'."
    );
  }

  const nodeEnv = process.env.NODE_ENV || "development";
  const defaultPort = 5000;
  const rawPort = process.env.PORT;
  const parsedPort = rawPort ? parseInt(rawPort, 10) : defaultPort;
  const port = !isNaN(parsedPort) && parsedPort > 0 ? parsedPort : defaultPort;

  return {
    PORT: port,
    DATABASE_URL: databaseUrl,
    NODE_ENV: nodeEnv,
    JWT_SECRET: jwtSecret,
    CORS_ORIGINS: parseCorsOrigins(process.env.CORS_ORIGIN),
    TRUST_PROXY: parseTrustProxy(process.env.TRUST_PROXY, nodeEnv),
    COOKIE_SAME_SITE: parseSameSite(process.env.COOKIE_SAME_SITE, nodeEnv),
  };
}

export const env = validateEnv();
