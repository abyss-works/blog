const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 120;

export function toKebab(title: string): string {
  const ascii = title.replace(/[^\x00-\x7F]/g, "");
  if (ascii.trim()) {
    return ascii
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  return "";
}

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= 1 &&
    slug.length <= MAX_SLUG_LENGTH &&
    SLUG_PATTERN.test(slug)
  );
}

/** URL 세그먼트(`/posts/{slug}-{urlId}` 또는 `/posts/{urlId}`)에서 마지막 8자 urlId를 추출한다. */
export function extractUrlId(param: string): string {
  return param.length >= 8 ? param.slice(-8) : param;
}

/** 글의 정규 URL 세그먼트(`{slug}-{id}` 또는 `{id}`)를 반환한다. */
export function canonicalPostSegment(post: {
  id: string;
  slug?: string | null;
}): string {
  return post.slug ? `${post.slug}-${post.id}` : post.id;
}
