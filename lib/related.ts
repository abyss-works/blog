import type { BlogMeta } from "@/types/blog";

export type RelatablePost = BlogMeta & { id: string };

/** 현재 글과 태그·카테고리 유사도를 계산해 관련 글을 최대 limit건 반환한다. */
export function selectRelatedPosts<T extends RelatablePost>(
  current: T,
  candidates: readonly T[],
  limit = 3,
): T[] {
  if (limit <= 0) return [];

  const currentTags = new Set(
    current.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean),
  );
  const currentCategory = current.category?.trim().toLowerCase() ?? "";

  const scored: Array<{ post: T; score: number }> = [];

  for (const candidate of candidates) {
    if (candidate.id === current.id) continue;

    let sharedTags = 0;
    if (currentTags.size > 0 && candidate.tags.length > 0) {
      const seen = new Set<string>();
      for (const tag of candidate.tags) {
        const normalized = tag.trim().toLowerCase();
        if (!normalized || seen.has(normalized)) continue;
        seen.add(normalized);
        if (currentTags.has(normalized)) sharedTags += 1;
      }
    }

    const candidateCategory = candidate.category?.trim().toLowerCase() ?? "";
    const sameCategory =
      currentCategory.length > 0 && candidateCategory === currentCategory
        ? 1
        : 0;

    const score = sharedTags * 3 + sameCategory * 2;
    if (score > 0) {
      scored.push({ post: candidate, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const dateDiff = b.post.date.localeCompare(a.post.date);
    if (dateDiff !== 0) return dateDiff;
    return a.post.id.localeCompare(b.post.id);
  });

  return scored.slice(0, limit).map((item) => item.post);
}
