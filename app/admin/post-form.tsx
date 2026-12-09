"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import {
  ArchiveIcon,
  CheckIcon,
  CopyIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import type { AdminPostDetail, PostStatusValue } from "@/types/blog";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { estimateReadingMinutes } from "@/lib/markdown";
import { normalizeTags } from "@/lib/post-validation";
import { toKebab } from "@/lib/slug";
import { cn, postHref } from "@/lib/utils";
import { PostContent } from "@/components/blocks/post-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const SNIPPETS: Record<string, string> = {
  H2: "\n## Section title\n\n",
  Code: "\n```ts\n// code\n```\n",
  Callout: "\n> [!NOTE]\n> 핵심 내용을 정리합니다.\n",
  List: "\n- 항목 1\n- 항목 2\n",
  Table: "\n| 항목 | 설명 |\n| --- | --- |\n| 값 1 | 내용 |\n",
};

interface DraftSnapshot {
  title: string;
  manualSlug: string;
  slugEdited: boolean;
  description: string;
  category: string;
  tags: string;
  date: string;
  content: string;
}

interface PostFormProps {
  mode?: "create" | "edit";
  initialPost?: AdminPostDetail;
  categories?: string[];
}

const STATUS_BADGE: Record<
  PostStatusValue,
  { label: string; dotClass: string; badgeClass: string }
> = {
  PUBLISHED: {
    label: "Published",
    dotClass: "bg-ok",
    badgeClass: "border-ok-border bg-ok-soft text-ok",
  },
  DRAFT: {
    label: "Draft",
    dotClass: "bg-warn",
    badgeClass: "border-warn-border bg-warn-soft text-warn",
  },
  ARCHIVED: {
    label: "Archived",
    dotClass: "bg-ink-muted",
    badgeClass: "border-border bg-sunken text-ink-muted",
  },
};

function createInitialSnapshot(initialPost?: AdminPostDetail): DraftSnapshot {
  return {
    title: initialPost?.title ?? "",
    manualSlug: initialPost?.slug ?? "",
    slugEdited: Boolean(initialPost?.slug),
    description: initialPost?.description ?? "",
    category: initialPost?.category ?? "",
    tags: initialPost?.tags.join(", ") ?? "",
    date: initialPost?.date ?? "",
    content: initialPost?.content ?? "",
  };
}

function snapshotsEqual(a: DraftSnapshot, b: DraftSnapshot): boolean {
  return (
    a.title === b.title &&
    a.manualSlug === b.manualSlug &&
    a.slugEdited === b.slugEdited &&
    a.description === b.description &&
    a.category === b.category &&
    a.tags === b.tags &&
    a.date === b.date &&
    a.content === b.content
  );
}

function readStoredDraft(key: string): DraftSnapshot | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (
      typeof obj.title !== "string" ||
      typeof obj.manualSlug !== "string" ||
      typeof obj.slugEdited !== "boolean" ||
      typeof obj.description !== "string" ||
      typeof obj.category !== "string" ||
      typeof obj.tags !== "string" ||
      typeof obj.date !== "string" ||
      typeof obj.content !== "string"
    ) {
      return null;
    }
    return {
      title: obj.title,
      manualSlug: obj.manualSlug,
      slugEdited: obj.slugEdited,
      description: obj.description,
      category: obj.category,
      tags: obj.tags,
      date: obj.date,
      content: obj.content,
    };
  } catch {
    return null;
  }
}

function removeStoredDraft(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // 스토리지 접근 불가 환경에서는 무시한다.
  }
}

function mapAdminError(status: number, fallback: string): string {
  switch (status) {
    case 400:
      return "입력 형식을 다시 확인해 주세요.";
    case 401:
      return "로그인이 만료되었습니다. 다시 로그인해 주세요.";
    case 403:
      return "이 글에 대한 권한이 없습니다.";
    case 404:
      return "대상 글을 찾을 수 없습니다.";
    case 415:
      return "요청 형식이 올바르지 않습니다.";
    default:
      return fallback;
  }
}

export function PostForm({
  mode = "create",
  initialPost,
  categories = [],
}: PostFormProps) {
  const router = useRouter();
  const initialSnapshot = useMemo(
    () => createInitialSnapshot(initialPost),
    [initialPost],
  );
  const storageKey =
    mode === "edit" && initialPost
      ? `abyssworks:draft:${initialPost.id}`
      : "abyssworks:draft:new";

  const [baseline, setBaseline] = useState<DraftSnapshot>(initialSnapshot);
  const [status, setStatus] = useState<PostStatusValue>(
    initialPost?.status ?? "DRAFT",
  );
  const [title, setTitle] = useState(initialSnapshot.title);
  const [manualSlug, setManualSlug] = useState(initialSnapshot.manualSlug);
  const [slugEdited, setSlugEdited] = useState(initialSnapshot.slugEdited);
  const [description, setDescription] = useState(initialSnapshot.description);
  const [tags, setTags] = useState(initialSnapshot.tags);
  const [category, setCategory] = useState(initialSnapshot.category);
  const [date, setDate] = useState(initialSnapshot.date);
  const [content, setContent] = useState(initialSnapshot.content);
  const [mobilePane, setMobilePane] = useState<"editor" | "preview">("editor");
  const [pendingDraft, setPendingDraft] = useState<DraftSnapshot | null>(null);
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const { copied, copy } = useCopyFeedback();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mountedRef = useRef(true);
  const categoryListId = useId();
  const paneTabsId = useId();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const currentSnapshot = useMemo<DraftSnapshot>(
    () => ({
      title,
      manualSlug,
      slugEdited,
      description,
      category,
      tags,
      date,
      content,
    }),
    [title, manualSlug, slugEdited, description, category, tags, date, content],
  );

  const isDirty = !snapshotsEqual(currentSnapshot, baseline);
  const saving = savingAction !== null;

  // 마운트 시 로컬 자동저장 초안 확인 (DB 원본을 덮어쓰지 않고 복원 배너로 제안)
  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = readStoredDraft(storageKey);
      if (stored && !snapshotsEqual(stored, initialSnapshot)) {
        setPendingDraft(stored);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [storageKey, initialSnapshot]);

  // 800ms 디바운스 로컬 자동저장
  useEffect(() => {
    if (!isDirty) return;
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(currentSnapshot));
      } catch {
        // 스토리지 용량 초과 또는 차단 환경에서는 무시한다.
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [currentSnapshot, isDirty, storageKey]);

  // 미저장 변경 경고
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const effectiveSlug = slugEdited ? manualSlug.trim() : toKebab(title);
  const deferredContent = useDeferredValue(content);
  const charCount = content.replace(/\s+/g, "").length;
  const readingMins = estimateReadingMinutes(content);
  const parsedTags = useMemo(() => normalizeTags(tags.split(",")), [tags]);

  function restoreDraft() {
    if (!pendingDraft) return;
    setTitle(pendingDraft.title);
    setManualSlug(pendingDraft.manualSlug);
    setSlugEdited(pendingDraft.slugEdited);
    setDescription(pendingDraft.description);
    setCategory(pendingDraft.category);
    setTags(pendingDraft.tags);
    setDate(pendingDraft.date);
    setContent(pendingDraft.content);
    setPendingDraft(null);
    setNotice("임시 저장된 초안을 복원했습니다.");
  }

  function discardDraft() {
    removeStoredDraft(storageKey);
    setPendingDraft(null);
  }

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

  const savePost = useCallback(
    async (targetStatus: PostStatusValue, actionLabel: string) => {
      if (!title.trim() || !content.trim()) {
        setError("제목과 본문을 입력해 주세요.");
        return;
      }

      setSavingAction(actionLabel);
      setError("");
      setNotice("");

      try {
        if (mode === "edit" && initialPost) {
          const res = await fetch(`/api/admin/posts/${initialPost.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description,
              content,
              slug: effectiveSlug || null,
              tags: parsedTags,
              category: category.trim() || null,
              status: targetStatus,
              date: date.trim() || null,
            }),
          });

          if (!res.ok) {
            setError(mapAdminError(res.status, "저장에 실패했습니다."));
            return;
          }

          const data = await res.json();
          removeStoredDraft(storageKey);
          setBaseline(currentSnapshot);
          setStatus(data.status ?? targetStatus);
          setPendingDraft(null);

          if (targetStatus === "PUBLISHED") {
            router.push(
              postHref({ id: data.id, slug: data.slug ?? undefined }),
            );
          } else {
            setNotice(
              targetStatus === "ARCHIVED"
                ? "글을 보관 처리했습니다."
                : "초안을 저장했습니다.",
            );
            router.refresh();
          }
          return;
        }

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
            status: targetStatus,
            date: date.trim() || undefined,
          }),
        });

        if (!res.ok) {
          setError(mapAdminError(res.status, "저장에 실패했습니다."));
          return;
        }

        const data = await res.json();
        removeStoredDraft(storageKey);
        setBaseline(currentSnapshot);
        setPendingDraft(null);

        if (targetStatus === "PUBLISHED") {
          router.push(postHref({ id: data.id, slug: data.slug ?? undefined }));
        } else {
          router.push(`/admin/${data.id}/edit`);
        }
      } catch {
        setError("네트워크 오류로 저장하지 못했습니다.");
      } finally {
        if (mountedRef.current) {
          setSavingAction(null);
        }
      }
    },
    [
      title,
      content,
      mode,
      initialPost,
      description,
      effectiveSlug,
      parsedTags,
      category,
      date,
      storageKey,
      currentSnapshot,
      router,
    ],
  );

  // Cmd/Ctrl+S 안전 저장 단축키 (초안을 실수로 발행하지 않도록 현재 상태/초안 유지)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (saving || deleting) return;
        const safeStatus: PostStatusValue =
          mode === "edit" ? status : "DRAFT";
        void savePost(safeStatus, "save");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleting, mode, savePost, saving, status]);

  async function handleDelete() {
    if (!initialPost) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/posts/${initialPost.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError(mapAdminError(res.status, "삭제에 실패했습니다."));
        setDeleting(false);
        return;
      }
      removeStoredDraft(storageKey);
      router.push("/admin");
      router.refresh();
    } catch {
      setError("네트워크 오류로 글을 삭제하지 못했습니다.");
      setDeleting(false);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void savePost("PUBLISHED", "publish");
  }

  const badge = STATUS_BADGE[status];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Local draft restore banner */}
      {pendingDraft && !isDirty && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-accent-border bg-accent-soft px-4 py-3 text-xs text-ink-primary"
        >
          <span className="flex items-center gap-2">
            <RotateCcwIcon aria-hidden="true" className="size-3.5 text-accent-soft-ink" />
            <span>이 브라우저에 저장된 임시 초안이 있습니다.</span>
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={restoreDraft}
            >
              Restore
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={discardDraft}
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {/* Studio topbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-medium",
              badge.badgeClass,
            )}
          >
            <span
              aria-hidden="true"
              className={cn("size-1.5 rounded-full", badge.dotClass)}
            />
            {badge.label}
          </span>
          {isDirty && (
            <span className="font-mono text-[11px] text-warn">Unsaved</span>
          )}
          <span aria-hidden="true" className="text-border-strong">
            ·
          </span>
          <span className="font-mono text-ink-muted tabular-nums">
            {charCount} chars · {readingMins} min
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void copy(content)}
            disabled={!content}
          >
            {copied ? (
              <CheckIcon aria-hidden="true" className="size-3.5 text-ok" />
            ) : (
              <CopyIcon aria-hidden="true" className="size-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy Markdown"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving || deleting}
            onClick={() => void savePost("DRAFT", "draft")}
          >
            {savingAction === "draft" ? "Saving..." : "Save draft"}
          </Button>

          {mode === "edit" && initialPost && status !== "ARCHIVED" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving || deleting}
              onClick={() => void savePost("ARCHIVED", "archive")}
            >
              <ArchiveIcon aria-hidden="true" className="size-3.5" />
              {savingAction === "archive" ? "Archiving..." : "Archive"}
            </Button>
          )}

          {mode === "edit" && initialPost && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving || deleting}
              onClick={() => setDeleteDialogOpen(true)}
              className="border-danger-border text-danger hover:bg-danger-soft hover:text-danger"
            >
              <Trash2Icon aria-hidden="true" className="size-3.5" />
              Delete
            </Button>
          )}

          <Button type="submit" size="sm" disabled={saving || deleting}>
            {savingAction === "publish"
              ? mode === "edit" && status === "PUBLISHED"
                ? "Updating..."
                : "Publishing..."
              : mode === "edit" && status === "PUBLISHED"
                ? "Update"
                : "Publish"}
          </Button>
        </div>

        <span className="sr-only" aria-live="polite">
          {copied ? "마크다운 본문을 복사했습니다." : ""}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-md border border-ok-border bg-ok-soft px-3.5 py-2.5 text-sm text-ok"
        >
          {notice}
        </p>
      )}

      {/* Mobile < lg segmented tabs */}
      <div
        role="tablist"
        aria-label="편집기 보기 전환"
        className="flex items-center gap-1 rounded-lg border border-border bg-sunken p-1 lg:hidden"
      >
        {(["editor", "preview"] as const).map((pane) => {
          const active = mobilePane === pane;
          return (
            <button
              key={pane}
              id={`${paneTabsId}-${pane}`}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobilePane(pane)}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-surface text-ink-primary"
                  : "text-ink-muted hover:text-ink-primary",
              )}
            >
              {pane === "editor" ? "Editor" : "Preview"}
            </button>
          );
        })}
      </div>

      {/* Split 2-column studio */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left pane: Editor */}
        <section
          aria-label="마크다운 편집기"
          className={cn(
            "flex flex-col overflow-hidden rounded-[14px] border border-border bg-surface",
            mobilePane !== "editor" && "hidden lg:flex",
          )}
        >
          <div className="flex items-center justify-between border-b border-border bg-sunken px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-ink-primary">
              Editor
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              Markdown · ⌘S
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

              <div className="space-y-1.5">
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
                  placeholder="제목에서 자동 생성됩니다"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="date" className="text-xs text-ink-muted">
                  Date
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="font-mono text-xs tabular-nums"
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
                  list={categories.length > 0 ? categoryListId : undefined}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Engineering"
                  maxLength={50}
                />
                {categories.length > 0 && (
                  <datalist id={categoryListId}>
                    {categories.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                )}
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
          className={cn(
            "flex flex-col overflow-hidden rounded-[14px] border border-border bg-surface",
            mobilePane !== "preview" && "hidden lg:flex",
          )}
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
              <p className="text-[1.5rem] leading-[1.28] font-semibold tracking-[-0.03em] break-words text-ink-primary">
                {title.trim() || "제목이 여기에 표시됩니다"}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11.5px] tabular-nums text-ink-muted">
                {category.trim() && (
                  <span className="rounded border border-accent-border bg-accent-soft px-2 py-0.5 font-sans font-medium text-accent-soft-ink">
                    {category.trim()}
                  </span>
                )}
                {date.trim() && <span>{date.trim()}</span>}
                <span>{readingMins} min</span>
              </div>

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

      {/* Delete confirmation dialog */}
      {mode === "edit" && initialPost && (
        <Dialog.Root
          open={deleteDialogOpen}
          onOpenChange={(next) => {
            if (!next && deleting) return;
            setDeleteDialogOpen(next);
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--modal-backdrop)] backdrop-blur-[4px]" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,440px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border-strong bg-surface p-6 shadow-[var(--modal-shadow)] focus:outline-none">
              <Dialog.Title className="text-base font-semibold text-ink-primary">
                Delete post
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm leading-relaxed text-ink-body">
                &ldquo;{initialPost.title}&rdquo; 글을 영구 삭제합니다. 삭제한
                글은 되돌릴 수 없습니다.
              </Dialog.Description>
              <div className="mt-6 flex items-center justify-end gap-2">
                <Dialog.Close asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={deleting}
                  >
                    Cancel
                  </Button>
                </Dialog.Close>
                <Button
                  type="button"
                  size="sm"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                  className="bg-danger text-[var(--destructive-foreground)] hover:opacity-90"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </form>
  );
}
