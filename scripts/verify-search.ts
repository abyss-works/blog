// 내비게이션 활성 판정 및 명령형 검색 필터 검증. 실행: pnpm exec tsx scripts/verify-search.ts
import assert from "node:assert/strict";
import { isActiveRoute } from "../lib/navigation";
import { toKebab } from "../lib/slug";
import {
  filterHeadings,
  filterSearchPosts,
  type SearchHeadingItem,
  type SearchPostItem,
} from "../lib/search";

// 1. isActiveRoute
assert.equal(isActiveRoute("/", "/"), true);
assert.equal(isActiveRoute("/posts/foo-12345678", "/"), true);
assert.equal(isActiveRoute("/tags", "/"), false);
assert.equal(isActiveRoute("/categories", "/"), false);

assert.equal(isActiveRoute("/tags", "/tags"), true);
assert.equal(isActiveRoute("/tags/k8s", "/tags"), true);
assert.equal(isActiveRoute("/tags-extra", "/tags"), false);

// 2. filterSearchPosts
const samplePosts: SearchPostItem[] = [
  {
    id: "11111111",
    slug: "k8s-networking",
    title: "Kubernetes 네트워크 구조 정리",
    description: "CNI와 Service 라우팅을 다룹니다.",
    date: "2026-11-01",
    category: "Infra",
    tags: ["k8s", "networking"],
    readingMinutes: 6,
  },
  {
    id: "22222222",
    slug: "nextjs-cache",
    title: "Next.js App Router 캐싱 전략",
    description: "Kubernetes 환경에서 ISR과 온디맨드 재검증을 운영한 기록입니다.",
    date: "2026-11-15",
    category: "Frontend",
    tags: ["Next.js", "kubernetes"],
    readingMinutes: 5,
  },
  {
    id: "33333333",
    slug: "prisma-pooling",
    title: "PostgreSQL 커넥션 풀링 실전",
    description: "PgBouncer와 Prisma 연결 수 튜닝 방법",
    date: "2026-12-01",
    category: "Database",
    tags: ["postgres", "prisma"],
    readingMinutes: 4,
  },
];

// 빈 검색어(공백 포함)는 전체 목록을 반환한다.
assert.equal(filterSearchPosts(samplePosts, "").length, 3);
assert.equal(filterSearchPosts(samplePosts, "   ").length, 3);

// 대소문자 무시로 제목, 설명, 카테고리, 태그를 검색한다.
assert.deepEqual(
  filterSearchPosts(samplePosts, "NEXT.JS").map((p) => p.id),
  ["22222222"],
);
assert.deepEqual(
  filterSearchPosts(samplePosts, "pgbouncer").map((p) => p.id),
  ["33333333"],
);
assert.deepEqual(
  filterSearchPosts(samplePosts, "DATABASE").map((p) => p.id),
  ["33333333"],
);
assert.deepEqual(
  filterSearchPosts(samplePosts, "NETWORKING").map((p) => p.id),
  ["11111111"],
);

// 한글 부분 문자열 일치를 지원한다.
assert.deepEqual(
  filterSearchPosts(samplePosts, "커넥션 풀링").map((p) => p.id),
  ["33333333"],
);
assert.deepEqual(
  filterSearchPosts(samplePosts, "재검증").map((p) => p.id),
  ["22222222"],
);

// 제목 일치 항목이 설명·태그 일치 항목보다 앞에 온다.
const reordered: SearchPostItem[] = [samplePosts[1], samplePosts[0]];
assert.deepEqual(
  filterSearchPosts(reordered, "kubernetes").map((p) => p.id),
  ["11111111", "22222222"],
);

// 일치 항목이 없으면 빈 배열을 반환한다.
assert.deepEqual(filterSearchPosts(samplePosts, "nonexistent-topic"), []);

// 3. filterHeadings
const sampleHeadings: SearchHeadingItem[] = [
  { id: "overview", text: "Overview", depth: 2 },
  { id: "cache-layer", text: "Cache Layer 설계", depth: 2 },
  { id: "invalidation", text: "캐시 무효화 전략", depth: 3 },
];

assert.equal(filterHeadings(sampleHeadings, "").length, 3);
assert.equal(filterHeadings(sampleHeadings, "  ").length, 3);
assert.deepEqual(
  filterHeadings(sampleHeadings, "cache").map((h) => h.id),
  ["cache-layer"],
);
assert.deepEqual(
  filterHeadings(sampleHeadings, "무효화").map((h) => h.id),
  ["invalidation"],
);
assert.deepEqual(filterHeadings(sampleHeadings, "없는항목"), []);

// 4. toKebab
assert.equal(toKebab("Hello World Architecture"), "hello-world-architecture");
assert.equal(toKebab("한글 제목만 있는 글"), "");
assert.equal(
  toKebab("  Next.js 16!!  ---  Cache & ISR (Guide)  "),
  "nextjs-16-cache-isr-guide",
);
assert.equal(toKebab("Kubernetes 네트워크 구조 정리"), "kubernetes");

console.log("verify-search: PASS 24");
