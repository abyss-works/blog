export interface CsrfCheckInput {
  method: string;
  url: string;
  headers: {
    origin?: string | null;
    referer?: string | null;
    host?: string | null;
    forwardedHost?: string | null;
    forwardedProto?: string | null;
    secFetchSite?: string | null;
    contentType?: string | null;
  };
  trustedOrigins?: string[];
  requireJsonContentType?: boolean;
}

export type CsrfCheckResult =
  | { ok: true }
  | { ok: false; status: 403 | 415; error: string };

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const JSON_REQUIRED_METHODS = new Set(["POST", "PUT", "PATCH"]);
const ALLOWED_FETCH_SITES = new Set(["same-origin", "none"]);
const INVALID_HOST_CHARS = /[\s/\\@?#]/;
const INVALID_ORIGIN_CHARS = /[?#@\\]/;

const FORBIDDEN: CsrfCheckResult = {
  ok: false,
  status: 403,
  error: "Forbidden",
};

const UNSUPPORTED_MEDIA_TYPE: CsrfCheckResult = {
  ok: false,
  status: 415,
  error: "Content-Type must be application/json",
};

function firstHeaderToken(value: string | null | undefined): string | null {
  if (!value) return null;
  const token = value.split(",")[0]?.trim();
  return token ? token : null;
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function parseUrlOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = parseUrl(trimmed);
  if (!parsed) return null;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }
  return parsed.origin;
}

function parseStrictOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (INVALID_ORIGIN_CHARS.test(trimmed) || trimmed.endsWith("/")) {
    return null;
  }
  const parsed = parseUrl(trimmed);
  if (!parsed) return null;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }
  if (
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.pathname !== "/" ||
    parsed.search !== "" ||
    parsed.hash !== ""
  ) {
    return null;
  }
  return parsed.origin;
}

function deriveAllowedOrigins(input: CsrfCheckInput): Set<string> {
  const allowedOrigins = new Set<string>();

  for (const trusted of input.trustedOrigins ?? []) {
    const origin = parseUrlOrigin(trusted);
    if (origin) {
      allowedOrigins.add(origin);
    }
  }

  if (allowedOrigins.size > 0) {
    return allowedOrigins;
  }

  const requestUrl = parseUrl(input.url);
  const forwardedProto = firstHeaderToken(
    input.headers.forwardedProto,
  )?.toLowerCase();
  const proto =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : requestUrl &&
          (requestUrl.protocol === "http:" || requestUrl.protocol === "https:")
        ? requestUrl.protocol.slice(0, -1)
        : null;

  const host =
    firstHeaderToken(input.headers.forwardedHost) ??
    firstHeaderToken(input.headers.host) ??
    (requestUrl?.host || null);

  if (proto && host && !INVALID_HOST_CHARS.test(host)) {
    const requestOrigin = parseStrictOrigin(`${proto}://${host}`);
    if (requestOrigin) {
      allowedOrigins.add(requestOrigin);
    }
  }

  return allowedOrigins;
}

export function verifyCsrf(input: CsrfCheckInput): CsrfCheckResult {
  const method = input.method.trim().toUpperCase();
  if (SAFE_METHODS.has(method)) {
    return { ok: true };
  }

  const secFetchSite = input.headers.secFetchSite?.trim().toLowerCase();
  if (secFetchSite && !ALLOWED_FETCH_SITES.has(secFetchSite)) {
    return FORBIDDEN;
  }

  const allowedOrigins = deriveAllowedOrigins(input);
  if (allowedOrigins.size === 0) {
    return FORBIDDEN;
  }

  const rawOrigin = input.headers.origin?.trim();
  if (rawOrigin) {
    const parsedOrigin = parseStrictOrigin(rawOrigin);
    if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
      return FORBIDDEN;
    }
  } else {
    const parsedRefererOrigin = parseUrlOrigin(input.headers.referer);
    if (!parsedRefererOrigin || !allowedOrigins.has(parsedRefererOrigin)) {
      return FORBIDDEN;
    }
  }

  const requireJsonContentType =
    input.requireJsonContentType ?? JSON_REQUIRED_METHODS.has(method);
  if (requireJsonContentType) {
    const mediaType = input.headers.contentType
      ?.split(";")[0]
      ?.trim()
      .toLowerCase();
    if (mediaType !== "application/json") {
      return UNSUPPORTED_MEDIA_TYPE;
    }
  }

  return { ok: true };
}
