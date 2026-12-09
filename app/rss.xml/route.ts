import { buildRssXml } from "@/lib/rss";
import { getSiteUrl } from "@/lib/site";
import { getPosts } from "@/services/post";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const posts = await getPosts();
    const xml = buildRssXml({
      siteUrl: getSiteUrl(),
      title: "Abyssworks Studio",
      description: "Solutions against the Deep",
      posts,
    });

    return new Response(xml, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (e) {
    console.error("failed to generate rss feed", e);
    return new Response("Failed to generate RSS feed", { status: 500 });
  }
}
