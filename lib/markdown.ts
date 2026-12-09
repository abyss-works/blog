export interface Heading {
  depth: 2 | 3;
  text: string;
  id: string;
}

/** 제목 텍스트를 앵커 id로 바꾼다. 한글·영숫자·하이픈만 남기고 소문자화한다. */
export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "section";
}

/** 같은 id가 반복되면 -2, -3 접미사를 붙인다. 렌더러와 목차가 같은 순서로 호출한다. */
export function uniqueIds() {
  const seen = new Map<string, number>();
  return (base: string): string => {
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
}

/** 펜스 코드 블록(3개 이상의 백틱·물결표)을 제거한 본문 줄을 반환한다. */
function stripFencedCode(markdown: string): string {
  const out: string[] = [];
  let fenceChar: string | null = null;
  let fenceLen = 0;

  for (const line of markdown.split("\n")) {
    const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fenceChar === null) {
      if (m) {
        const ch = m[1][0];
        // CommonMark: 백틱 인포 문자열에 백틱이 포함되면 펜스가 아니다.
        if (ch === "`" && m[2].includes("`")) {
          out.push(line);
        } else {
          fenceChar = ch;
          fenceLen = m[1].length;
        }
        continue;
      }
      out.push(line);
    } else if (m && m[1][0] === fenceChar && m[1].length >= fenceLen && m[2].trim() === "") {
      fenceChar = null;
      fenceLen = 0;
    }
  }
  return out.join("\n");
}

/** CommonMark 규칙에 맞춰 단일·다중 백틱 인라인 코드 스팬을 제거한다. */
function stripInlineCode(text: string): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    if (text[i] === "`") {
      let len = 1;
      while (i + len < text.length && text[i + len] === "`") len++;
      let close = i + len;
      let found = -1;
      while (close < text.length) {
        if (text[close] === "`") {
          let run = 1;
          while (close + run < text.length && text[close + run] === "`") run++;
          if (run === len) {
            found = close + run;
            break;
          }
          close += run;
        } else {
          close++;
        }
      }
      if (found !== -1) {
        out += " ";
        i = found;
        continue;
      }
      out += text.slice(i, i + len);
      i += len;
      continue;
    }
    out += text[i];
    i++;
  }
  return out;
}

/** 마크다운에서 h2·h3를 뽑는다. 펜스 코드 블록(```, ~~~) 안은 건너뛴다. */
export function extractHeadings(markdown: string): Heading[] {
  const headings: Heading[] = [];
  const nextId = uniqueIds();
  let fenceChar: string | null = null;
  let fenceLen = 0;

  for (const line of markdown.split("\n")) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fenceChar === null && fenceMatch) {
      const ch = fenceMatch[1][0];
      if (!(ch === "`" && fenceMatch[2].includes("`"))) {
        fenceChar = ch;
        fenceLen = fenceMatch[1].length;
        continue;
      }
    } else if (
      fenceChar !== null &&
      fenceMatch &&
      fenceMatch[1][0] === fenceChar &&
      fenceMatch[1].length >= fenceLen &&
      fenceMatch[2].trim() === ""
    ) {
      fenceChar = null;
      fenceLen = 0;
      continue;
    }
    if (fenceChar !== null) continue;

    const m = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = m[2].trim();
    headings.push({
      depth: m[1].length as 2 | 3,
      text,
      id: nextId(slugify(text)),
    });
  }
  return headings;
}

/** 마크다운 본문의 예상 읽기 시간(분)을 계산한다. 빈 문자열은 0을 반환한다. */
export function estimateReadingMinutes(
  markdown: string | null | undefined,
): number {
  if (!markdown) return 0;
  const plain = stripInlineCode(stripFencedCode(markdown))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~\-|]/g, " ");

  const cjkChars =
    (plain.match(/[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) ?? [])
      .length;
  const latinWords = (plain.match(/[A-Za-z0-9]+/g) ?? []).length;
  if (cjkChars === 0 && latinWords === 0) return 0;

  // 한국어 분당 ~400자, 영문 분당 ~220단어 기준
  const minutes = cjkChars / 400 + latinWords / 220;
  return Math.max(1, Math.round(minutes));
}

/** 마크다운 이미지 경로가 안전한지 검증한다. 프로토콜 상대 URL(`//...`)과 위험 스킴을 차단한다. */
export function isSafeImageSrc(src: string | undefined): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("//")) return false;
  if (trimmed.startsWith("/")) return true;
  if (trimmed.startsWith("./") || trimmed.startsWith("../")) return true;
  return /^https?:\/\//i.test(trimmed);
}

export type CalloutKind = "note" | "tip" | "important" | "warning" | "caution";

const CALLOUT_LABELS: Record<CalloutKind, string> = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
};

const CALLOUT_PATTERN = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i;

/** GFM 알림 마커(`[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)]`)를 파싱한다. */
export function parseCalloutMarker(
  text: string,
): { kind: CalloutKind; label: string } | null {
  const match = CALLOUT_PATTERN.exec(text.trim());
  if (!match) return null;
  const kind = match[1].toLowerCase() as CalloutKind;
  return { kind, label: CALLOUT_LABELS[kind] };
}

const CODE_META_TITLE_PATTERN =
  /(?:^|\s)title=(?:"([^"]+)"|'([^']+)'|([^\s]+))/;
const MAX_CODE_TITLE_LENGTH = 120;

/** 펜스 코드 블록 meta 문자열에서 `title=...` 값을 추출한다. */
export function extractCodeMetaTitle(
  meta: string | null | undefined,
): string | null {
  if (!meta) return null;
  const match = CODE_META_TITLE_PATTERN.exec(meta);
  if (!match) return null;
  const raw = (match[1] ?? match[2] ?? match[3] ?? "").trim();
  if (!raw) return null;
  return raw.slice(0, MAX_CODE_TITLE_LENGTH);
}

interface MdastNode {
  type?: string;
  meta?: string | null;
  data?: {
    hProperties?: Record<string, unknown>;
    [key: string]: unknown;
  };
  children?: MdastNode[];
}

function visitCodeMetaTitle(node: MdastNode): void {
  if (node.type === "code" && typeof node.meta === "string") {
    const title = extractCodeMetaTitle(node.meta);
    if (title) {
      node.data = node.data ?? {};
      node.data.hProperties = {
        ...(node.data.hProperties ?? {}),
        "data-title": title,
      };
    }
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      visitCodeMetaTitle(child);
    }
  }
}

/** 코드 펜스의 `title="..."` 메타 속성을 `code` 요소의 `data-title`로 전달하는 remark 플러그인. */
export function remarkCodeMetaTitle() {
  return (tree: MdastNode) => {
    visitCodeMetaTitle(tree);
  };
}
