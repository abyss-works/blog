import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { PostStatus } from "@/lib/generated/prisma/enums";
import {
  createPostSchema,
  normalizeSlugInput,
  normalizeTags,
  parsePostDate,
} from "@/lib/post-validation";
import { withAuth } from "@/lib/with-auth";
import { getPosts } from "@/services/post";

export async function GET() {
  try {
    const posts = await getPosts();
    return NextResponse.json(
      { posts },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("failed to fetch posts", e);
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 },
    );
  }
}

export const POST = withAuth(async (request, _context, session) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const {
    title,
    description,
    content,
    slug: clientSlug,
    tags,
    category,
    status: requestedStatus,
    date: rawDate,
  } = parsed.data;

  let parsedDate: Date | null = null;
  if (rawDate !== undefined && rawDate !== "") {
    parsedDate = parsePostDate(rawDate);
    if (!parsedDate) {
      return NextResponse.json(
        { error: "Invalid date format (expected YYYY-MM-DD)" },
        { status: 400 },
      );
    }
  }

  const status = requestedStatus ?? PostStatus.PUBLISHED;
  const resolvedDate =
    parsedDate ?? (status === PostStatus.PUBLISHED ? new Date() : null);

  try {
    const uuid = crypto.randomUUID();

    const post = await prisma.post.create({
      data: {
        id: uuid,
        urlId: uuid.substring(0, 8),
        slug: normalizeSlugInput(clientSlug, title),
        title,
        description: description ?? "",
        content,
        tags: normalizeTags(tags),
        category: category || null,
        status,
        date: resolvedDate,
        authorId: session.user.id,
      },
    });

    return NextResponse.json({
      ok: true,
      id: post.urlId,
      slug: post.slug,
      status: post.status,
    });
  } catch (e) {
    console.error("failed to create post", e);
    return NextResponse.json(
      { error: "Failed to create post" },
      { status: 500 },
    );
  }
});
