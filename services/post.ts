import { cache } from "react";
import { prisma } from "@/lib/db";
import {
  estimateReadingMinutes,
  extractHeadings,
  type Heading,
} from "@/lib/markdown";
import { selectRelatedPosts } from "@/lib/related";
import type {
  AdminPostDetail,
  AdminPostMeta,
  BlogMeta,
  BlogPost,
  Count,
  PostStatusValue,
} from "@/types/blog";
import { PostStatus } from "@/lib/generated/prisma/enums";
import type { PostModel } from "@/lib/generated/prisma/models/Post";

const PUBLISHED_ORDER_BY = [
  { date: { sort: "desc" as const, nulls: "last" as const } },
  { createdAt: "desc" as const },
];

const METADATA_SELECT = {
  urlId: true,
  slug: true,
  title: true,
  description: true,
  date: true,
  tags: true,
  category: true,
  createdAt: true,
  updatedAt: true,
} as const;

type PostMetadataRow = {
  urlId: string;
  slug: string | null;
  title: string;
  description: string | null;
  date: Date | null;
  tags: string[];
  category: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function formatPostDate(date: Date | null, fallback: Date): string {
  return (date ?? fallback).toISOString().split("T")[0];
}

function toBlogMeta(post: PostMetadataRow & { content?: string | null }): BlogMeta {
  const readingMinutes =
    post.content !== undefined ? estimateReadingMinutes(post.content) : 0;
  return {
    title: post.title,
    description: post.description ?? "",
    date: formatPostDate(post.date, post.createdAt),
    updatedAt: post.updatedAt.toISOString(),
    tags: post.tags,
    category: post.category ?? undefined,
    readingMinutes: readingMinutes > 0 ? readingMinutes : undefined,
  };
}

function toAdminPostMeta(post: PostModel): AdminPostMeta {
  const readingMinutes = estimateReadingMinutes(post.content);
  return {
    id: post.urlId,
    slug: post.slug ?? undefined,
    title: post.title,
    description: post.description ?? "",
    date: post.date ? post.date.toISOString().split("T")[0] : null,
    tags: post.tags,
    category: post.category ?? undefined,
    readingMinutes: readingMinutes > 0 ? readingMinutes : undefined,
    status: post.status,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

export async function getPosts(
  filter: { tag?: string; category?: string } = {},
): Promise<BlogPost[]> {
  const posts: PostModel[] = await prisma.post.findMany({
    where: {
      status: PostStatus.PUBLISHED,
      ...(filter.tag !== undefined && { tags: { has: filter.tag } }),
      ...(filter.category !== undefined && { category: filter.category }),
    },
    orderBy: PUBLISHED_ORDER_BY,
  });

  return posts.map((p) => ({
    id: p.urlId,
    slug: p.slug ?? undefined,
    ...toBlogMeta(p),
  }));
}

function countNames(names: string[]): Count[] {
  const map = new Map<string, number>();
  for (const name of names) map.set(name, (map.get(name) ?? 0) + 1);
  return [...map]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

/** 글 목록에서 카테고리·태그별 글 수를 파생한다. 이름 오름차순(ko). */
export function deriveTaxonomy(posts: readonly BlogMeta[]): {
  categories: Count[];
  tags: Count[];
} {
  return {
    categories: countNames(
      posts.flatMap((post) => (post.category ? [post.category] : [])),
    ),
    tags: countNames(posts.flatMap((post) => post.tags)),
  };
}

/** 발행 글 기준 카테고리·태그별 글 수. 이름 오름차순. */
export async function getTaxonomy(): Promise<{
  categories: Count[];
  tags: Count[];
}> {
  const rows = await prisma.post.findMany({
    where: { status: PostStatus.PUBLISHED },
    select: { category: true, tags: true },
  });
  return {
    categories: countNames(
      rows.flatMap((r) => (r.category ? [r.category] : [])),
    ),
    tags: countNames(rows.flatMap((r) => r.tags)),
  };
}

/** 홈 화면에 필요한 발행 글 목록, 카테고리 집계, 대표 글 H2 목차를 단일 조회로 반환한다. */
export async function getHomeData(): Promise<{
  posts: BlogPost[];
  categories: Count[];
  featuredHeadings: Heading[];
}> {
  const rows: PostModel[] = await prisma.post.findMany({
    where: { status: PostStatus.PUBLISHED },
    orderBy: PUBLISHED_ORDER_BY,
  });

  const featuredHeadings = rows[0]?.content
    ? extractHeadings(rows[0].content)
        .filter((heading) => heading.depth === 2)
        .slice(0, 6)
    : [];

  const posts: BlogPost[] = rows.map((p) => ({
    id: p.urlId,
    slug: p.slug ?? undefined,
    ...toBlogMeta(p),
  }));

  const { categories } = deriveTaxonomy(posts);
  return { posts, categories, featuredHeadings };
}

async function getPublishedPostMetadata(): Promise<BlogPost[]> {
  const rows = await prisma.post.findMany({
    where: { status: PostStatus.PUBLISHED },
    select: METADATA_SELECT,
    orderBy: PUBLISHED_ORDER_BY,
  });

  return rows.map((p) => ({
    id: p.urlId,
    slug: p.slug ?? undefined,
    ...toBlogMeta(p),
  }));
}

/** 본문 없이 메타데이터만 조회해 이전/다음 글과 관련 글을 한 번에 계산한다. */
export async function getPostNavigationAndRelated(
  urlId: string,
  currentPost: BlogPost,
): Promise<{
  prev: BlogPost | null;
  next: BlogPost | null;
  related: BlogPost[];
}> {
  const posts = await getPublishedPostMetadata();
  const i = posts.findIndex((p) => p.id === urlId);
  const prev = i >= 0 ? (posts[i + 1] ?? null) : null;
  const next = i >= 0 ? (posts[i - 1] ?? null) : null;
  const related = selectRelatedPosts(currentPost, posts, 3);
  return { prev, next, related };
}

/** 날짜 내림차순 목록에서 양옆 글. prev는 더 오래된 글, next는 더 새 글. */
export async function getAdjacentPosts(
  urlId: string,
): Promise<{ prev: BlogPost | null; next: BlogPost | null }> {
  const posts = await getPublishedPostMetadata();
  const i = posts.findIndex((p) => p.id === urlId);
  if (i < 0) return { prev: null, next: null };
  return { prev: posts[i + 1] ?? null, next: posts[i - 1] ?? null };
}

export const getPostByUrlId = cache(
  async (urlId: string): Promise<BlogPost | null> => {
    const post: PostModel | null = await prisma.post.findFirst({
      where: { urlId, status: PostStatus.PUBLISHED },
    });

    if (!post) return null;

    return {
      id: post.urlId,
      slug: post.slug ?? undefined,
      content: post.content ?? undefined,
      ...toBlogMeta(post),
    };
  },
);

export async function getAdminPosts(
  authorId: string,
  status?: PostStatusValue,
): Promise<AdminPostMeta[]> {
  const posts: PostModel[] = await prisma.post.findMany({
    where: {
      ...(status !== undefined ? { status } : {}),
      OR: [{ authorId: null }, { authorId }],
    },
    orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
  });

  return posts.map(toAdminPostMeta);
}

export async function getAdminPostByUrlId(
  urlId: string,
  authorId: string,
): Promise<AdminPostDetail | null> {
  const post: PostModel | null = await prisma.post.findFirst({
    where: {
      urlId,
      OR: [{ authorId: null }, { authorId }],
    },
  });

  if (!post) return null;

  return {
    ...toAdminPostMeta(post),
    content: post.content ?? "",
  };
}
