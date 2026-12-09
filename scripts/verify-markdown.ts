// 목차 추출 및 읽기 시간 계산 검증. 실행: pnpm exec tsx scripts/verify-markdown.ts
import assert from "node:assert/strict";
import {
  estimateReadingMinutes,
  extractCodeMetaTitle,
  extractHeadings,
  isSafeImageSrc,
  parseCalloutMarker,
  remarkCodeMetaTitle,
  slugify,
} from "../lib/markdown";

// 펜스 안의 ## 는 제목이 아니고, h1은 목차에 넣지 않는다.
const a = extractHeadings(
  "# 제목\n## 설치\n```sh\n## not heading\n```\n### 한글 제목\n~~~\n## also not\n~~~\n",
);
assert.deepEqual(
  a.map((h) => [h.depth, h.id]),
  [
    [2, "설치"],
    [3, "한글-제목"],
  ],
);

// 같은 제목은 -2, -3 접미사로 구분한다.
const b = extractHeadings("## a\n## a\n## a\n");
assert.deepEqual(
  b.map((h) => h.id),
  ["a", "a-2", "a-3"],
);

// 기호만 있는 제목도 빈 id가 되지 않는다.
assert.equal(slugify("!!!"), "section");
assert.equal(slugify("  Hello, World! "), "hello-world");

// 읽기 시간 계산: 빈·공백 입력은 0, 짧은 본문은 최소 1분, 긴 본문은 분 단위로 반올림한다.
assert.equal(estimateReadingMinutes(""), 0);
assert.equal(estimateReadingMinutes("   \n\t  "), 0);
assert.equal(estimateReadingMinutes(null), 0);
assert.equal(estimateReadingMinutes("짧은 문장입니다."), 1);
assert.equal(estimateReadingMinutes("가".repeat(800)), 2);
assert.equal(estimateReadingMinutes("word ".repeat(660)), 3);
assert.equal(estimateReadingMinutes("가".repeat(400) + " " + "word ".repeat(220)), 2);

// 4백틱 펜스 안의 3백틱 코드 블록과 다중 백틱 인라인 코드를 정확히 제외한다.
assert.equal(
  estimateReadingMinutes("````md\n```ts\n" + "word ".repeat(660) + "\n```\n````\n"),
  0,
);
assert.equal(
  estimateReadingMinutes("``a`b`` " + "가".repeat(1200) + " `inline`"),
  3,
);

// 이미지 마크다운은 제외하고 링크 텍스트는 본문으로 센다.
assert.equal(
  estimateReadingMinutes("![alt](https://example.com/a.png) [링크 텍스트](https://example.com)"),
  1,
);

// 이미지 URL 안전성 검증: 루트 상대·상대·http(s)만 허용하고 프로토콜 상대(//)와 위험 스킴을 차단한다.
assert.equal(isSafeImageSrc("/images/a.svg"), true);
assert.equal(isSafeImageSrc("./a.png"), true);
assert.equal(isSafeImageSrc("../a.png"), true);
assert.equal(isSafeImageSrc("https://example.com/a.png"), true);
assert.equal(isSafeImageSrc("http://example.com/a.png"), true);
assert.equal(isSafeImageSrc("//evil.example/a.png"), false);
assert.equal(isSafeImageSrc("///evil.example/a.png"), false);
assert.equal(isSafeImageSrc("javascript:alert(1)"), false);
assert.equal(isSafeImageSrc("data:image/svg+xml;base64,abc"), false);
assert.equal(isSafeImageSrc(""), false);
assert.equal(isSafeImageSrc(undefined), false);

// GFM 알림 마커 파싱 검증 (5종 + 대소문자 무시 + 일반 텍스트 거부)
assert.deepEqual(parseCalloutMarker("[!NOTE]"), { kind: "note", label: "Note" });
assert.deepEqual(parseCalloutMarker("[!tip]"), { kind: "tip", label: "Tip" });
assert.deepEqual(parseCalloutMarker("  [!Important]  "), {
  kind: "important",
  label: "Important",
});
assert.deepEqual(parseCalloutMarker("[!WARNING]"), {
  kind: "warning",
  label: "Warning",
});
assert.deepEqual(parseCalloutMarker("[!caution]"), {
  kind: "caution",
  label: "Caution",
});
assert.equal(parseCalloutMarker("[!UNKNOWN]"), null);
assert.equal(parseCalloutMarker("[!NOTE] extra text"), null);
assert.equal(parseCalloutMarker("일반 인용문"), null);

// 코드 블록 meta title 추출 및 remark 플러그인 검증
assert.equal(extractCodeMetaTitle('title="lib/csrf.ts"'), "lib/csrf.ts");
assert.equal(extractCodeMetaTitle("title='app/layout.tsx'"), "app/layout.tsx");
assert.equal(extractCodeMetaTitle("title=next.config.ts"), "next.config.ts");
assert.equal(
  extractCodeMetaTitle('showLineNumbers title="components/code-block.tsx"'),
  "components/code-block.tsx",
);
assert.equal(extractCodeMetaTitle(""), null);
assert.equal(extractCodeMetaTitle(null), null);
assert.equal(extractCodeMetaTitle("no-title-here"), null);

const tree: {
  type: string;
  children: Array<{
    type: string;
    meta?: string | null;
    data?: { hProperties?: Record<string, unknown> };
  }>;
} = {
  type: "root",
  children: [
    { type: "code", meta: 'title="lib/csrf.ts"' },
    { type: "code", meta: null },
  ],
};
remarkCodeMetaTitle()(tree);
assert.equal(tree.children[0].data?.hProperties?.["data-title"], "lib/csrf.ts");
assert.equal(tree.children[1].data, undefined);

console.log("verify-markdown: PASS 42");
