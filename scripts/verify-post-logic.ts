// 글 검증·슬러그·관련 글 선택 순수 로직 검증. 실행: pnpm exec tsx scripts/verify-post-logic.ts
import assert from "node:assert/strict";
import {
  createPostSchema,
  normalizeSlugInput,
  normalizeTags,
  parsePostDate,
  postStatusSchema,
  updatePostSchema,
} from "../lib/post-validation";
import { selectRelatedPosts, type RelatablePost } from "../lib/related";
import {
  canonicalPostSegment,
  extractUrlId,
  isValidSlug,
  toKebab,
} from "../lib/slug";

let passed = 0;
function check(fn: () => void) {
  fn();
  passed += 1;
}

// 1. lib/slug.ts
check(() => {
  assert.equal(isValidSlug("hello-world"), true);
  assert.equal(isValidSlug("a"), true);
  assert.equal(isValidSlug("k8s-v1-31"), true);
  assert.equal(isValidSlug("a".repeat(120)), true);
});

check(() => {
  assert.equal(isValidSlug(""), false);
  assert.equal(isValidSlug("Hello-World"), false);
  assert.equal(isValidSlug("-leading"), false);
  assert.equal(isValidSlug("trailing-"), false);
  assert.equal(isValidSlug("double--hyphen"), false);
  assert.equal(isValidSlug("with space"), false);
  assert.equal(isValidSlug("한글-슬러그"), false);
  assert.equal(isValidSlug("a".repeat(121)), false);
});

check(() => {
  assert.equal(extractUrlId("my-slug-12345678"), "12345678");
  assert.equal(extractUrlId("12345678"), "12345678");
  assert.equal(extractUrlId("short"), "short");
  assert.equal(extractUrlId("a-b-c-deadbeef"), "deadbeef");
});

check(() => {
  assert.equal(
    canonicalPostSegment({ id: "12345678", slug: "nextjs-cache" }),
    "nextjs-cache-12345678",
  );
  assert.equal(canonicalPostSegment({ id: "12345678", slug: null }), "12345678");
  assert.equal(
    canonicalPostSegment({ id: "12345678", slug: undefined }),
    "12345678",
  );
  assert.equal(canonicalPostSegment({ id: "12345678", slug: "" }), "12345678");
  assert.equal(toKebab("Next.js 16 Guide"), "nextjs-16-guide");
});

// 2. lib/post-validation.ts — parsePostDate
check(() => {
  const d1 = parsePostDate("2026-12-09");
  assert.ok(d1 instanceof Date);
  assert.equal(d1.toISOString(), "2026-12-09T00:00:00.000Z");

  // 윤년 2월 29일 허용
  const leap = parsePostDate("2024-02-29");
  assert.ok(leap instanceof Date);
  assert.equal(leap.toISOString(), "2024-02-29T00:00:00.000Z");
});

check(() => {
  // 평년 2월 29일, 2월 31일, 4월 31일, 형식 오류 거부
  assert.equal(parsePostDate("2026-02-29"), null);
  assert.equal(parsePostDate("2026-02-31"), null);
  assert.equal(parsePostDate("2026-04-31"), null);
  assert.equal(parsePostDate("2026-13-01"), null);
  assert.equal(parsePostDate("2026-00-10"), null);
  assert.equal(parsePostDate("2026-1-9"), null);
  assert.equal(parsePostDate("2026/12/09"), null);
  assert.equal(parsePostDate("2026-12-09T00:00:00Z"), null);
  assert.equal(parsePostDate(""), null);
});

// 3. lib/post-validation.ts — normalizeTags
check(() => {
  assert.deepEqual(
    normalizeTags(["  k8s ", "", "  ", "nextjs", "k8s", "prisma", "nextjs "]),
    ["k8s", "nextjs", "prisma"],
  );
  assert.deepEqual(normalizeTags([]), []);
});

// 4. lib/post-validation.ts — normalizeSlugInput
check(() => {
  assert.equal(normalizeSlugInput("custom-slug", "Ignored Title"), "custom-slug");
  assert.equal(normalizeSlugInput("  My Custom Slug! ", "Fallback"), "my-custom-slug");
  assert.equal(normalizeSlugInput(undefined, "Kubernetes Architecture"), "kubernetes-architecture");
  assert.equal(normalizeSlugInput("", "한글 제목만"), null);
  assert.equal(normalizeSlugInput(null), null);
  assert.equal(normalizeSlugInput("   "), null);
  assert.equal(normalizeSlugInput("a".repeat(130))?.length, 120);
});

// 5. lib/post-validation.ts — schemas
check(() => {
  assert.equal(postStatusSchema.safeParse("DRAFT").success, true);
  assert.equal(postStatusSchema.safeParse("PUBLISHED").success, true);
  assert.equal(postStatusSchema.safeParse("ARCHIVED").success, true);
  assert.equal(postStatusSchema.safeParse("DELETED").success, false);
});

check(() => {
  const ok = createPostSchema.safeParse({
    title: "  제목  ",
    content: "본문",
  });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.title, "제목");
    assert.deepEqual(ok.data.tags, []);
    assert.equal(ok.data.status, undefined);
  }

  assert.equal(
    createPostSchema.safeParse({ title: "   ", content: "본문" }).success,
    false,
  );
  assert.equal(
    createPostSchema.safeParse({ title: "제목", content: "" }).success,
    false,
  );
  assert.equal(
    createPostSchema.safeParse({ title: "a".repeat(201), content: "본문" }).success,
    false,
  );
});

check(() => {
  assert.equal(updatePostSchema.safeParse({}).success, false);
  assert.equal(
    updatePostSchema.safeParse({ title: undefined }).success,
    false,
  );
  assert.equal(
    updatePostSchema.safeParse({
      status: "ARCHIVED",
      category: null,
      description: null,
      slug: null,
      date: null,
    }).success,
    true,
  );
});

// 6. lib/related.ts — selectRelatedPosts
const posts: RelatablePost[] = [
  {
    id: "00000001",
    title: "Current",
    description: "",
    date: "2026-12-01",
    category: "Infra",
    tags: ["k8s", "cilium", "gitops"],
  },
  {
    id: "00000002",
    title: "Two shared tags + same category (score 8)",
    description: "",
    date: "2026-11-01",
    category: "infra",
    tags: ["K8S", "Cilium"],
  },
  {
    id: "00000003",
    title: "One shared tag + same category (score 5, newer)",
    description: "",
    date: "2026-12-05",
    category: "Infra",
    tags: ["gitops"],
  },
  {
    id: "00000004",
    title: "One shared tag + same category (score 5, older)",
    description: "",
    date: "2026-10-01",
    category: "Infra",
    tags: ["k8s"],
  },
  {
    id: "00000005",
    title: "Same category only (score 2)",
    description: "",
    date: "2026-12-08",
    category: "Infra",
    tags: ["terraform"],
  },
  {
    id: "00000006",
    title: "Unrelated (score 0)",
    description: "",
    date: "2026-12-09",
    category: "Frontend",
    tags: ["react"],
  },
];

check(() => {
  const related = selectRelatedPosts(posts[0], posts, 3);
  assert.deepEqual(
    related.map((p) => p.id),
    ["00000002", "00000003", "00000004"],
  );
});

check(() => {
  // 관련 없는 글은 제외하고, limit을 넘겨도 score > 0 항목만 반환한다.
  const allRelated = selectRelatedPosts(posts[0], posts, 10);
  assert.deepEqual(
    allRelated.map((p) => p.id),
    ["00000002", "00000003", "00000004", "00000005"],
  );
  assert.deepEqual(selectRelatedPosts(posts[5], posts, 3), []);
  assert.deepEqual(selectRelatedPosts(posts[0], posts, 0), []);
});

check(() => {
  // 점수·날짜가 모두 같으면 id 오름차순으로 결정적으로 정렬한다.
  const tied: RelatablePost[] = [
    posts[0],
    {
      id: "zzzzzzzz",
      title: "Z",
      description: "",
      date: "2026-12-02",
      category: "Other",
      tags: ["k8s"],
    },
    {
      id: "aaaaaaaa",
      title: "A",
      description: "",
      date: "2026-12-02",
      category: "Other",
      tags: ["k8s"],
    },
  ];
  assert.deepEqual(
    selectRelatedPosts(posts[0], tied, 2).map((p) => p.id),
    ["aaaaaaaa", "zzzzzzzz"],
  );
});

console.log(`verify-post-logic: PASS ${passed}`);
