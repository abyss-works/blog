"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, CopyIcon } from "lucide-react";
import { estimateReadingMinutes } from "@/lib/markdown";
import { postHref } from "@/lib/utils";
import { PostContent } from "@/components/blocks/post-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function toKebab(title: string): string {
  const ascii = title.replace(/[^\x00-\x7F]/g, "");
  if (ascii.trim()) {
    return ascii
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  return "";
}

const SNIPPETS: Record<string, string> = {
  H2: "\n## Section title\n\n",
  Code: "\n```ts\n// code\n```\n",
  Callout: "\n> 핵심 요약이나 주의사항을 적습니다.\n",
  List: "\n- 항목 1\n- 항목 2\n",
  Table: "\n| 항목 | 설명 |\n| --- | --- |\n| 값 1 | 내용 |\n",
};

export function PostForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [manualSlug, setManualSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const effectiveSlug = slugEdited ? manualSlug.trim() : toKebab(title);
  const deferredContent = useDeferredValue(content);
  const charCount = content.replace(/\s+/g, "").length;
  const readingMins = estimateReadingMinutes(content);
  const parsedTags = tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  function insertSnippet(label: keyof typeof SNIPPETS) {
    const snippet = SNIPPETS[label];
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = content.slice(0, start) + snippet + content.slice(end);
    setContent(next);
    const cursorPos = start + snippet.length;
    requestAnimationFrame(() => {
      if (!mountedRef.current || !textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(cursorPos, cursorPos);
    });
  }

  async function handleCopyMarkdown() {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      if (!mountedRef.current) return;
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setCopied(false);
      }, 1800);
    } catch {
      // 클립보드 권한이 거부된 환경에서는 상태를 바꾸지 않는다.
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          content,
          slug: effectiveSlug || undefined,
          tags: parsedTags,
          category: category.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "저장에 실패했습니다.");
        setSaving(false);
        return;
      }

      const data = await res.json();
      router.push(postHref({ id: data.id, slug: data.slug ?? undefined }));
    } catch {
      setError("네트워크 오류로 저장하지 못했습니다.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Studio topbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-ink-primary">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-ok"
            />
            Draft
          </span>
          <span aria-hidden="true" className="text-border-strong">
            ·
          </span>
          <span className="font-mono text-ink-muted tabular-nums">
            {charCount} chars · {readingMins} min
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCopyMarkdown}
            disabled={!content}
          >
            {copied ? (
              <CheckIcon aria-hidden="true" className="size-3.5 text-ok" />
            ) : (
              <CopyIcon aria-hidden="true" className="size-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy Markdown"}</span>
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? "Publishing..." : "Publish"}
          </Button>
        </div>
        <span className="sr-only" aria-live="polite">
          {copied ? "마크다운 본문을 복사했습니다." : ""}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {/* Split 2-column studio */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left pane: Editor */}
        <section
          aria-label="마크다운 편집기"
          className="flex flex-col overflow-hidden rounded-[14px] border border-border bg-surface"
        >
          <div className="flex items-center justify-between border-b border-border bg-sunken px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-ink-primary">
              Editor
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              Markdown
            </span>
          </div>

          <div className="space-y-4 p-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="title" className="text-xs text-ink-muted">
                  Title
                </Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="글 제목을 입력하세요"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="slug" className="text-xs text-ink-muted">
                  Slug
                </Label>
                <Input
                  id="slug"
                  value={slugEdited ? manualSlug : toKebab(title)}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setManualSlug(e.target.value);
                  }}
                  placeholder="auto-generated-from-title"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="description" className="text-xs text-ink-muted">
                  Description
                </Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="글 목록과 메타 설명에 표시될 한두 문장 요약"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-xs text-ink-muted">
                  Category
                </Label>
                <Input
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Engineering"
                  maxLength={50}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tags" className="text-xs text-ink-muted">
                  Tags
                </Label>
                <Input
                  id="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Next.js, Architecture"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="content" className="text-xs text-ink-muted">
                  Body
                </Label>
                <div
                  role="toolbar"
                  aria-label="마크다운 서식 도구"
                  className="flex flex-wrap items-center gap-1"
                >
                  {(Object.keys(SNIPPETS) as Array<keyof typeof SNIPPETS>).map(
                    (label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => insertSnippet(label)}
                        className="rounded border border-border bg-sunken px-2 py-0.5 font-mono text-[11px] text-ink-muted transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {label}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <Textarea
                ref={textareaRef}
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="마크다운으로 본문을 작성하세요..."
                rows={18}
                className="min-h-[420px] resize-y font-mono text-[13px] leading-[1.72]"
                required
              />
            </div>
          </div>
        </section>

        {/* Right pane: Live Preview */}
        <section
          aria-label="실시간 미리보기"
          className="flex flex-col overflow-hidden rounded-[14px] border border-border bg-surface"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border bg-sunken px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-ink-primary">
              Preview
            </span>
            <span className="truncate font-mono text-[11px] text-ink-muted">
              /posts/{effectiveSlug || "auto"}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="mb-6 border-b border-border pb-5">
              <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[11.5px] tabular-nums text-ink-muted">
                {category.trim() && (
                  <span className="rounded border border-accent-border bg-accent-soft px-2 py-0.5 font-sans font-medium text-accent-soft-ink">
                    {category.trim()}
                  </span>
                )}
                <span>{readingMins} min</span>
              </div>

              <p className="text-[1.5rem] leading-[1.28] font-semibold tracking-[-0.03em] break-words text-ink-primary">
                {title.trim() || "제목이 여기에 표시됩니다"}
              </p>

              {description.trim() && (
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink-body">
                  {description.trim()}
                </p>
              )}

              {parsedTags.length > 0 && (
                <ul className="mt-3.5 flex flex-wrap gap-1.5">
                  {parsedTags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded border border-border bg-sunken px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                    >
                      #{tag}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {deferredContent.trim() ? (
              <PostContent content={deferredContent} />
            ) : (
              <p className="py-12 text-center text-sm text-ink-muted">
                왼쪽 편집기에 마크다운을 입력하면 실시간으로 미리보기가 표시됩니다.
              </p>
            )}
          </div>
        </section>
      </div>
    </form>
  );
}
