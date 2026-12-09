import { postHref } from "@/lib/utils";
import type { BlogPost } from "@/types/blog";

const SITE_NAME = "Abyssworks Studio";
const SITE_DESCRIPTION = "Solutions against the Deep";

export function buildWebsiteJsonLd(siteUrl: URL) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: siteUrl.toString(),
    inLanguage: "ko-KR",
  };
}

export function buildArticleJsonLd(siteUrl: URL, post: BlogPost) {
  const url = new URL(postHref(post), siteUrl).toString();
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    ...(post.description ? { description: post.description } : {}),
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    datePublished: post.date,
    dateModified: post.updatedAt ?? post.date,
    ...(post.category ? { articleSection: post.category } : {}),
    ...(post.tags.length > 0 ? { keywords: post.tags.join(", ") } : {}),
    inLanguage: "ko-KR",
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl.toString(),
    },
  };
}

/** `<script type="application/ld+json">` 안에 안전하게 삽입할 수 있도록 JSON-LD를 직렬화한다. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
