import { NextResponse } from "next/server";
import { postStatusSchema } from "@/lib/post-validation";
import { withAuth } from "@/lib/with-auth";
import { getAdminPosts } from "@/services/post";
import type { PostStatusValue } from "@/types/blog";

export const GET = withAuth(async (request, _context, session) => {
  const rawStatus = request.nextUrl.searchParams.get("status");
  let status: PostStatusValue | undefined;

  if (rawStatus !== null && rawStatus !== "") {
    const parsed = postStatusSchema.safeParse(rawStatus);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status filter" },
        { status: 400 },
      );
    }
    status = parsed.data;
  }

  try {
    const posts = await getAdminPosts(session.user.id, status);
    return NextResponse.json(
      { posts },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("failed to fetch admin posts", e);
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 },
    );
  }
});
