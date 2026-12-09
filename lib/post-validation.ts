import { z } from "zod";
import { isValidSlug, toKebab } from "@/lib/slug";

export const postStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** YYYY-MM-DD 형식과 실제 달력 날짜 여부를 검증해 UTC Date로 반환한다. */
export function parsePostDate(input: string): Date | null {
  const match = DATE_PATTERN.exec(input);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/** 태그 목록을 공백 제거·빈 항목 제거·중복 제거(최초 등장 순서 유지)한다. */
export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

/** 사용자 입력 슬러그 또는 제목 폴백을 정규화하고 유효하지 않으면 null을 반환한다. */
export function normalizeSlugInput(
  rawSlug: string | undefined | null,
  fallbackTitle?: string,
): string | null {
  const source = rawSlug?.trim() || fallbackTitle?.trim() || "";
  if (!source) return null;

  const candidate = isValidSlug(source)
    ? source
    : toKebab(source).slice(0, 120).replace(/-+$/, "");

  return candidate && isValidSlug(candidate) ? candidate : null;
}

export const createPostSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(500).optional(),
  content: z.string().min(1),
  slug: z.string().trim().max(120).optional(),
  tags: z.array(z.string()).default([]),
  category: z.string().trim().max(50).optional(),
  status: postStatusSchema.optional(),
  date: z.string().trim().optional(),
});

export const updatePostSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    content: z.string().min(1).optional(),
    slug: z.string().trim().max(120).nullable().optional(),
    tags: z.array(z.string()).optional(),
    category: z.string().trim().max(50).nullable().optional(),
    status: postStatusSchema.optional(),
    date: z.string().trim().nullable().optional(),
  })
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "At least one field required",
  );
