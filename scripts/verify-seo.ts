// SEO 유틸(사이트 URL·색인 판정·RSS XML·JSON-LD 직렬화) 검증. 실행: pnpm exec tsx scripts/verify-seo.ts
import assert from "node:assert/strict";
import {
  buildArticleJsonLd,
  buildWebsiteJsonLd,
  serializeJsonLd,
} from "../lib/json-ld";
import { buildRssXml, escapeXml } from "../lib/rss";
import { getSiteUrl, isIndexableSite } from "../lib/site";
import type { BlogPost } from "../types/blog";

let passed = 0;
function check(fn: () => void) {
  fn();
  passed += 1;
}

// 1. getSiteUrl
check(() => {
  assert.equal(
    getSiteUrl({ SITE_URL: "https://blog.abyssworks.dev" }).origin,
    "https://blog.abyssworks.dev",
  );
  assert.equal(
    getSiteUrl({ BETTER_AUTH_URL: "https://blog-stage.abyssworks.dev" }).origin,
    "https://blog-stage.abyssworks.dev",
  );
  assert.equal(
    getSiteUrl({ SITE_URL: "not a valid url" }).origin,
    "https://blog.abyssworks.dev",
  );
  assert.equal(
    getSiteUrl({ SITE_URL: "javascript:alert(1)" }).origin,
    "https://blog.abyssworks.dev",
  );
});

// 2. isIndexableSite
check(() => {
  // 운영 도메인 또는 DEPLOY_ENV=production 은 색인 허용
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog.abyssworks.dev",
      DEPLOY_ENV: "production",
    }),
    true,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog.abyssworks.dev",
    }),
    true,
  );
});

check(() => {
  // stage / preview / localhost / ROBOTS_NOINDEX=true 는 색인 차단
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog.abyssworks.dev",
      DEPLOY_ENV: "production",
      ROBOTS_NOINDEX: "true",
    }),
    false,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog.abyssworks.dev",
      DEPLOY_ENV: "stage",
    }),
    false,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog.abyssworks.dev",
      DEPLOY_ENV: "preview",
    }),
    false,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog.abyssworks.dev",
      DEPLOY_ENV: "staging",
    }),
    false,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog-stage.abyssworks.dev",
    }),
    false,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "https://blog-preview.abyssworks.dev",
    }),
    false,
  );
  assert.equal(
    isIndexableSite({
      SITE_URL: "http://localhost:3000",
    }),
    false,
  );
});

// 3. escapeXml & buildRssXml
check(() => {
  assert.equal(
    escapeXml(`A & B <tag> "quote" 'single'\x00\x07\x0B\x1F`),
    "A &amp; B &lt;tag&gt; &quot;quote&quot; &apos;single&apos;",
  );
});

check(() => {
  const siteUrl = new URL("https://blog.abyssworks.dev");
  const posts: BlogPost[] = [
    {
      id: "12345678",
      slug: "k8s-cilium",
      title: `Cilium & eBPF <Guide>`,
      description: `Using "Cilium" & 'eBPF'\x00 in prod`,
      date: "2026-12-09",
      updatedAt: "2026-12-09T02:00:00.000Z",
      category: "Infra",
      tags: ["k8s", "Infra", "cilium"],
    },
  ];
  const xml = buildRssXml({
    siteUrl,
    title: "Abyssworks Studio",
    description: "Solutions against the Deep",
    posts,
  });

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(
    xml.includes(
      '<atom:link href="https://blog.abyssworks.dev/rss.xml" rel="self" type="application/rss+xml" />',
    ),
  );
  assert.ok(xml.includes("<title>Cilium &amp; eBPF &lt;Guide&gt;</title>"));
  assert.ok(
    xml.includes(
      "<link>https://blog.abyssworks.dev/posts/k8s-cilium-12345678</link>",
    ),
  );
  assert.ok(
    xml.includes(
      "<description>Using &quot;Cilium&quot; &amp; &apos;eBPF&apos; in prod</description>",
    ),
  );
  // 제어 문자 제거 확인
  assert.equal(xml.includes("\x00"), false);
  // 중복 카테고리 제거 확인 ("Infra"는 1번만)
  assert.equal(xml.match(/<category>Infra<\/category>/g)?.length, 1);
});

check(() => {
  // 최대 30개 글까지만 포함
  const manyPosts: BlogPost[] = Array.from({ length: 35 }, (_, i) => ({
    id: String(i + 1).padStart(8, "0"),
    slug: `post-${i + 1}`,
    title: `Post ${i + 1}`,
    description: "",
    date: "2026-12-09",
    tags: [],
  }));
  const xml = buildRssXml({
    siteUrl: new URL("https://blog.abyssworks.dev"),
    title: "Abyssworks Studio",
    description: "Solutions against the Deep",
    posts: manyPosts,
  });
  assert.equal(xml.match(/<item>/g)?.length, 30);
});

// 4. JSON-LD & XSS safety
check(() => {
  const siteUrl = new URL("https://blog.abyssworks.dev");
  const website = buildWebsiteJsonLd(siteUrl);
  assert.equal(website["@type"], "WebSite");
  assert.equal(website.url, "https://blog.abyssworks.dev/");

  const post: BlogPost = {
    id: "abcd1234",
    slug: "xss-test",
    title: "</script><script>alert(1)</script> & test",
    description: "Line\u2028Sep\u2029End",
    date: "2026-12-09",
    updatedAt: "2026-12-09T03:00:00.000Z",
    category: "Security",
    tags: ["xss", "json-ld"],
  };
  const article = buildArticleJsonLd(siteUrl, post);
  assert.equal(article["@type"], "BlogPosting");
  assert.equal(
    article.url,
    "https://blog.abyssworks.dev/posts/xss-test-abcd1234",
  );

  const serialized = serializeJsonLd(article);
  assert.equal(serialized.includes("</script>"), false);
  assert.equal(serialized.includes("<"), false);
  assert.equal(serialized.includes(">"), false);
  assert.equal(serialized.includes("&"), false);
  assert.equal(serialized.includes("\u2028"), false);
  assert.equal(serialized.includes("\u2029"), false);
  assert.ok(serialized.includes("\\u003c/script\\u003e"));
  // JSON.parse로 원본 복원 가능
  const parsed = JSON.parse(serialized) as { headline: string };
  assert.equal(parsed.headline, post.title);
});

console.log(`verify-seo: PASS ${passed}`);
