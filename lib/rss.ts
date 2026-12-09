import { postHref } from "@/lib/utils";
import type { BlogPost } from "@/types/blog";

const MAX_RSS_ITEMS = 30;
const INVALID_XML_CONTROL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F]/g;

/** XML 특수문자를 이스케이프하고 XML 1.0에서 금지된 제어 문자를 제거한다. */
export function escapeXml(value: string): string {
  return value
    .replace(INVALID_XML_CONTROL_CHARS, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc2822Date(dateStr: string): string | null {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toUTCString();
}

export interface BuildRssOptions {
  siteUrl: URL;
  title: string;
  description: string;
  posts: readonly BlogPost[];
}

/** RSS 2.0 + Atom self link XML 문자열을 생성한다. 최신 30개 글까지 포함한다. */
export function buildRssXml({
  siteUrl,
  title,
  description,
  posts,
}: BuildRssOptions): string {
  const feedUrl = new URL("/rss.xml", siteUrl).toString();
  const homeUrl = siteUrl.toString();
  const recentPosts = posts.slice(0, MAX_RSS_ITEMS);

  const itemsXml = recentPosts
    .map((post) => {
      const link = new URL(postHref(post), siteUrl).toString();
      const pubDate = toRfc2822Date(post.date);
      const categories = Array.from(
        new Set([
          ...(post.category ? [post.category] : []),
          ...post.tags,
        ]),
      );

      const lines = [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        ...(pubDate ? [`      <pubDate>${escapeXml(pubDate)}</pubDate>`] : []),
        `      <description>${escapeXml(post.description)}</description>`,
        ...categories.map(
          (cat) => `      <category>${escapeXml(cat)}</category>`,
        ),
        "    </item>",
      ];
      return lines.join("\n");
    })
    .join("\n");

  const lastBuildDate =
    recentPosts.length > 0
      ? toRfc2822Date(recentPosts[0].updatedAt ?? recentPosts[0].date)
      : null;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(homeUrl)}</link>`,
    `    <description>${escapeXml(description)}</description>`,
    "    <language>ko</language>",
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...(lastBuildDate
      ? [`    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`]
      : []),
    ...(itemsXml ? [itemsXml] : []),
    "  </channel>",
    "</rss>",
  ].join("\n");
}
