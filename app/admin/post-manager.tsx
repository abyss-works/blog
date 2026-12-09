"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import {
  ArchiveIcon,
  ExternalLinkIcon,
  PenLineIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
import type { AdminPostMeta, PostStatusValue } from "@/types/blog";
import { cn, formatMonth, postHref } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PostManagerProps {
  initialPosts: AdminPostMeta[];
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

type FilterKey = "ALL" | PostStatusValue;

const STATUS_BADGE: Record<
  PostStatusValue,
  { label: string; className: string }
> = {
  PUBLISHED: {
    label: "Published",
    className: "border-ok-border bg-ok-soft text-ok",
  },
  DRAFT: {
    label: "Draft",
    className: "border-warn-border bg-warn-soft text-warn",
  },
  ARCHIVED: {
    label: "Archived",
    className: "border-border bg-sunken text-ink-muted",
  },
};

export function PostManager({ initialPosts }: PostManagerProps) {
  const router = useRouter();
  const [posts, setPosts] = useState<AdminPostMeta[]>(initialPosts);
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPostMeta | null>(null);
  const [error, setError] = useState("");

  const counts = useMemo(() => {
    let published = 0;
    let draft = 0;
    let archived = 0;
    for (const post of posts) {
      if (post.status === "PUBLISHED") published += 1;
      else if (post.status === "DRAFT") draft += 1;
      else archived += 1;
    }
    return {
      ALL: posts.length,
      PUBLISHED: published,
      DRAFT: draft,
      ARCHIVED: archived,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (filter !== "ALL" && post.status !== filter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        (post.category?.toLowerCase().includes(q) ?? false) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, filter, query]);

  async function handleStatusChange(
    post: AdminPostMeta,
    nextStatus: PostStatusValue,
  ) {
    setBusyId(post.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setError(mapAdminError(res.status, "상태를 변경하지 못했습니다."));
        return;
      }
      const today = new Date().toISOString().split("T")[0];
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? {
                ...item,
                status: nextStatus,
                date:
                  nextStatus === "PUBLISHED" && item.date === null
                    ? today
                    : item.date,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
      router.refresh();
    } catch {
      setError("네트워크 오류로 글 상태를 변경하지 못했습니다.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/posts/${target.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError(mapAdminError(res.status, "삭제에 실패했습니다."));
        return;
      }
      setPosts((prev) => prev.filter((item) => item.id !== target.id));
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setError("네트워크 오류로 글을 삭제하지 못했습니다.");
    } finally {
      setBusyId(null);
    }
  }

  const tabs: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "ALL", label: "All", count: counts.ALL },
    { key: "PUBLISHED", label: "Published", count: counts.PUBLISHED },
    { key: "DRAFT", label: "Drafts", count: counts.DRAFT },
    { key: "ARCHIVED", label: "Archived", count: counts.ARCHIVED },
  ];

  return (
    <div className="space-y-5">
      {/* Filter & action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="글 상태 필터"
          className="-mx-1 flex max-w-full items-center gap-1 overflow-x-auto p-1"
        >
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-accent-border bg-accent-soft font-medium text-accent-soft-ink"
                    : "border-transparent bg-transparent text-ink-muted hover:border-border hover:bg-surface hover:text-ink-primary",
                )}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="제목·카테고리 필터..."
            aria-label="글 목록 검색"
            className="h-8 w-52 text-xs"
          />
          <Button asChild size="sm">
            <Link href="/admin/new">
              <PlusIcon aria-hidden="true" className="size-3.5" />
              New Post
            </Link>
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {/* Hairline post list */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          조건에 맞는 글이 없습니다.
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {filteredPosts.map((post) => {
            const badge = STATUS_BADGE[post.status];
            const isBusy = busyId === post.id;
            return (
              <li
                key={post.id}
                className="flex flex-col gap-3 py-4 transition-colors hover:bg-surface-hover sm:flex-row sm:items-center sm:justify-between sm:px-3"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium",
                        badge.className,
                      )}
                    >
                      {badge.label}
                    </span>
                    <Link
                      href={`/admin/${post.id}/edit`}
                      className="min-w-0 truncate text-[15px] font-medium text-ink-primary transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
                    >
                      {post.title}
                    </Link>
                    {post.status === "PUBLISHED" && (
                      <Link
                        href={postHref(post)}
                        aria-label={`${post.title} 공개 페이지 열기`}
                        className="inline-flex items-center text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
                      >
                        <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11.5px] tabular-nums text-ink-muted">
                    <span>
                      {post.date ? formatMonth(post.date) : "Unscheduled"}
                    </span>
                    {post.category && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans text-ink-body">
                          {post.category}
                        </span>
                      </>
                    )}
                    {post.readingMinutes !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{post.readingMinutes} min</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/${post.id}/edit`}>
                      <PenLineIcon aria-hidden="true" className="size-3.5" />
                      Edit
                    </Link>
                  </Button>

                  {post.status === "PUBLISHED" ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(post, "ARCHIVED")}
                    >
                      <ArchiveIcon aria-hidden="true" className="size-3.5" />
                      Archive
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(post, "PUBLISHED")}
                    >
                      <SendIcon aria-hidden="true" className="size-3.5" />
                      Publish
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(post)}
                    className="border-danger-border text-danger hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2Icon aria-hidden="true" className="size-3.5" />
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Delete confirmation dialog */}
      <Dialog.Root
        open={deleteTarget !== null}
        onOpenChange={(next) => {
          if (!next && busyId === null) setDeleteTarget(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--modal-backdrop)] backdrop-blur-[4px]" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,440px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border-strong bg-surface p-6 shadow-[var(--modal-shadow)] focus:outline-none">
            <Dialog.Title className="text-base font-semibold text-ink-primary">
              Delete post
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-relaxed text-ink-body">
              &ldquo;{deleteTarget?.title}&rdquo; 글을 영구 삭제합니다. 삭제한
              글은 되돌릴 수 없습니다.
            </Dialog.Description>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Dialog.Close asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId !== null}
                >
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                type="button"
                size="sm"
                disabled={busyId !== null}
                onClick={() => void handleConfirmDelete()}
                className="bg-danger text-[var(--destructive-foreground)] hover:opacity-90"
              >
                {busyId !== null ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
