import { assessCsrf, hasSessionCookie } from "@/lib/csrf";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);
const FORWARDED_REQUEST_HEADERS = [
  "cookie",
  "content-type",
  "accept",
  "origin",
  "sec-fetch-site",
  "sec-fetch-mode",
  "sec-fetch-dest",
] as const;

export class ProxyDestinationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProxyDestinationError";
  }
}

/**
 * Fixed server-side origin for the Render API. The browser cannot choose this
 * destination; only BACKEND_API_URL, or local development's default, is used.
 */
export function resolveBackendOrigin(raw = process.env.BACKEND_API_URL): URL {
  const value = raw?.trim() ? raw.trim() : "http://localhost:5001";

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ProxyDestinationError("BACKEND_API_URL must be an absolute URL");
  }

  if (url.username || url.password) {
    throw new ProxyDestinationError("BACKEND_API_URL must not include credentials");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ProxyDestinationError("BACKEND_API_URL must use http or https");
  }

  const local = LOCAL_HOSTS.has(url.hostname);
  if (url.protocol === "http:" && !local) {
    throw new ProxyDestinationError("BACKEND_API_URL must use https outside localhost");
  }

  return new URL(`${url.protocol}//${url.host}`);
}

export function buildBackendUrl(
  path: string[],
  search = "",
  origin = resolveBackendOrigin()
): URL {
  if (
    path.length === 0 ||
    path.some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._~-]+$/.test(segment)
    )
  ) {
    throw new ProxyDestinationError("Invalid API path");
  }

  const url = new URL(origin.toString());
  url.pathname = `/api/${path.map((segment) => encodeURIComponent(segment)).join("/")}`;
  url.search = search
    ? search.startsWith("?")
      ? search
      : `?${search}`
    : "";
  return url;
}

function forwardedRequestHeaders(request: Request): Headers {
  const headers = new Headers();

  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  return headers;
}

export function rejectCrossSite(request: Request): Response | null {
  const requestUrl = new URL(request.url);
  const assessment = assessCsrf({
    method: request.method,
    origin: request.headers.get("origin"),
    secFetchSite: request.headers.get("sec-fetch-site"),
    secFetchMode: request.headers.get("sec-fetch-mode"),
    secFetchDest: request.headers.get("sec-fetch-dest"),
    hasSessionCookie: hasSessionCookie(request.headers.get("cookie")),
    allowedOrigins: [requestUrl.origin],
  });

  if (assessment.allowed) return null;

  return Response.json(
    { status: "error", message: "Cross-site request rejected" },
    { status: 403 }
  );
}

function forwardedResponseHeaders(upstream: Response): Headers {
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];

  for (const cookie of setCookies) {
    headers.append("set-cookie", cookie);
  }

  return headers;
}

/**
 * Forwards one same-origin /api request to the fixed backend origin.
 * Cookie and Set-Cookie are copied explicitly. Upstream redirects are not followed.
 */
export async function proxyApiRequest(
  request: Request,
  path: string[],
  fetchImpl: typeof fetch = fetch
): Promise<Response> {
  const rejected = rejectCrossSite(request);
  if (rejected) return rejected;

  const target = buildBackendUrl(path, new URL(request.url).search);
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";

  const upstream = await fetchImpl(target, {
    method,
    headers: forwardedRequestHeaders(request),
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual",
  });

  return new Response(method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers: forwardedResponseHeaders(upstream),
  });
}
