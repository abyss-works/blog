const DEFAULT_SITE_URL = "https://blog.abyssworks.dev";
const PRODUCTION_HOSTNAME = "blog.abyssworks.dev";

export type SiteEnv = Record<string, string | undefined>;

/** 사이트 기준 URL을 반환한다. 환경 변수가 없거나 잘못된 형식이면 기본 URL로 폴백한다. */
export function getSiteUrl(env: SiteEnv = process.env): URL {
  const raw = env.SITE_URL?.trim() || env.BETTER_AUTH_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed;
      }
    } catch {
      // 잘못된 URL 형식은 기본 URL로 폴백한다.
    }
  }
  return new URL(DEFAULT_SITE_URL);
}

/** 검색 엔진 색인을 허용해야 하는 운영 사이트인지 판정한다. */
export function isIndexableSite(env: SiteEnv = process.env): boolean {
  if (env.ROBOTS_NOINDEX?.trim().toLowerCase() === "true") {
    return false;
  }

  const deployEnv = env.DEPLOY_ENV?.trim().toLowerCase();
  if (deployEnv === "preview" || deployEnv === "stage") {
    return false;
  }
  if (deployEnv === "production") {
    return true;
  }

  return getSiteUrl(env).hostname === PRODUCTION_HOSTNAME;
}
