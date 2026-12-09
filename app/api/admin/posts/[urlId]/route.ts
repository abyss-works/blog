import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PostStatus } from "@/lib/generated/prisma/enums";
import { estimateReadingMinutes } from "@/lib/markdown";
import {
  normalizeSlugInput,
  normalizeTags,
  parsePostDate,
  updatePostSchema,
} from "@/lib/post-validation";
import { withAuth } from "@/lib/with-auth";
import type { AdminPostDetail } from "@/types/blog";

interface RouteContext {
  params: Promise<{ urlId: string }>;
}

const URL_ID_PATTERN = /^[a-zA-Z0-9-]{4,32}$/;

function isOwnerOrUnowned(
  authorId: string | null,
  sessionUserId: string,
): boolean {
  return authorId === null || authorId === sessionUserId;
}

export const GET = withAuth<RouteContext>(
  async (_request, context, session) => {
    const { urlId } = await context.params;
    if (!URL_ID_PATTERN.test(urlId)) {
      return NextResponse.json({ error: "Invalid post id" }, { status: 400 });
    }

    try {
      const existing = await prisma.post.findUnique({ where: { urlId } });
      if (!existing) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      if (!isOwnerOrUnowned(existing.authorId, session.user.id)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const readingMinutes = estimateReadingMinutes(existing.content);
      const post: AdminPostDetail = {
        id: existing.urlId,
        slug: existing.slug ?? undefined,
        title: existing.title,
        description: existing.description ?? "",
        date: existing.date ? existing.date.toISOString().split("T")[0] : null,
        tags: existing.tags,
        category: existing.category ?? undefined,
        readingMinutes: readingMinutes > 0 ? readingMinutes : undefined,
        status: existing.status,
        createdAt: existing.createdAt.toISOString(),
        updatedAt: existing.updatedAt.toISOString(),
        content: existing.content ?? "",
      };

      return NextResponse.json(
        { post },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (e) {
      console.error("failed to fetch admin post", e);
      return NextResponse.json(
        { error: "Failed to fetch post" },
        { status: 500 },
      );
    }
  },
);

export const PATCH = withAuth<RouteContext>(
  async (request, context, session) => {
    const { urlId } = await context.params;
    if (!URL_ID_PATTERN.test(urlId)) {
      return NextResponse.json({ error: "Invalid post id" }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updatePostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    let parsedDate: Date | null | undefined;
    if (parsed.data.date !== undefined) {
      if (parsed.data.date === null || parsed.data.date === "") {
        parsedDate = null;
      } else {
        const validDate = parsePostDate(parsed.data.date);
        if (!validDate) {
          return NextResponse.json(
            { error: "Invalid date format (expected YYYY-MM-DD)" },
            { status: 400 },
          );
        }
        parsedDate = validDate;
      }
    }

    try {
      const existing = await prisma.post.findUnique({ where: { urlId } });
      if (!existing) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      if (!isOwnerOrUnowned(existing.authorId, session.user.id)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const nextStatus = parsed.data.status ?? existing.status;
      let nextDate = parsedDate !== undefined ? parsedDate : existing.date;
      if (nextStatus === PostStatus.PUBLISHED && nextDate === null) {
        nextDate = new Date();
      }

      const data: {
        title?: string;
        description?: string;
        content?: string;
        slug?: string | null;
        tags?: string[];
        category?: string | null;
        status?: PostStatus;
        date?: Date | null;
      } = {};

      if (parsed.data.title !== undefined) {
        data.title = parsed.data.title;
      }
      if (parsed.data.description !== undefined) {
        data.description = parsed.data.description ?? "";
      }
      if (parsed.data.content !== undefined) {
        data.content = parsed.data.content;
      }
      if (parsed.data.slug !== undefined) {
        data.slug =
          parsed.data.slug === null || parsed.data.slug === ""
            ? null
            : normalizeSlugInput(parsed.data.slug);
      }
      if (parsed.data.tags !== undefined) {
        data.tags = normalizeTags(parsed.data.tags);
      }
      if (parsed.data.category !== undefined) {
        data.category =
          parsed.data.category === null || parsed.data.category === ""
            ? null
            : parsed.data.category;
      }
      if (parsed.data.status !== undefined) {
        data.status = parsed.data.status;
      }
      if (
        parsedDate !== undefined ||
        (nextStatus === PostStatus.PUBLISHED && existing.date === null)
      ) {
        data.date = nextDate;
      }

      const updated = await prisma.post.update({
        where: { id: existing.id },
        data,
      });

      return NextResponse.json({
        ok: true,
        id: updated.urlId,
        slug: updated.slug,
        status: updated.status,
      });
    } catch (e) {
      console.error("failed to update post", e);
      return NextResponse.json(
        { error: "Failed to update post" },
        { status: 500 },
      );
    }
  },
);

export const DELETE = withAuth<RouteContext>(
  async (_request, context, session) => {
    const { urlId } = await context.params;
    if (!URL_ID_PATTERN.test(urlId)) {
      return NextResponse.json({ error: "Invalid post id" }, { status: 400 });
    }

    try {
      const existing = await prisma.post.findUnique({ where: { urlId } });
      if (!existing) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      if (!isOwnerOrUnowned(existing.authorId, session.user.id)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await prisma.post.delete({ where: { id: existing.id } });
      return NextResponse.json({ ok: true, id: existing.urlId });
    } catch (e) {
      console.error("failed to delete post", e);
      return NextResponse.json(
        { error: "Failed to delete post" },
        { status: 500 },
      );
    }
  },
);
