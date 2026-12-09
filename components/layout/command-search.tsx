"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Dialog } from "radix-ui";
import {
  FileTextIcon,
  FolderIcon,
  HashIcon,
  MoonIcon,
  RotateCwIcon,
  SearchIcon,
  SunIcon,
  TagIcon,
  XIcon,
} from "lucide-react";
import { cn, formatMonth, postHref } from "@/lib/utils";
import {
  filterHeadings,
  filterSearchPosts,
  type SearchHeadingItem,
  type SearchPostItem,
} from "@/lib/search";

type FetchStatus = "idle" | "loading" | "ready" | "error";

type CommandEntry =
  | { key: string; group: "articles"; href: string }
  | { key: string; group: "headings"; headingId: string }
  | { key: string; group: "actions"; onSelect: () => void };

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

function readArticleHeadings(): SearchHeadingItem[] {
  if (typeof document === "undefined") return [];
  const nodes = document.querySelectorAll<HTMLElement>(
    "#article-content h2[id], #article-content h3[id]",
  );
  const items: SearchHeadingItem[] = [];
  for (const el of nodes) {
    const id = el.id.trim();
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".sr-only").forEach((hidden) => hidden.remove());
    const raw = (clone.textContent ?? "").replace(/#\s*$/, "").trim();
    if (!id || !raw) continue;
    items.push({
      id,
      text: raw,
      depth: el.tagName === "H2" ? 2 : 3,
    });
  }
  return items;
}

export function CommandSearch() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<FetchStatus>("idle");
  const [posts, setPosts] = useState<SearchPostItem[]>([]);
  const [headings, setHeadings] = useState<SearchHeadingItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingHeadingIdRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const listboxId = useId();
  const optionId = (idx: number) => `${listboxId}-opt-${idx}`;

  const loadPosts = useCallback(async (opts?: { silent?: boolean }) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (!opts?.silent) {
      setStatus("loading");
    }
    try {
      const res = await fetch("/api/posts", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: unknown = await res.json();
      if (
        !data ||
        typeof data !== "object" ||
        !("posts" in data) ||
        !Array.isArray((data as { posts: unknown }).posts)
      ) {
        throw new Error("Invalid response");
      }
      setPosts((data as { posts: SearchPostItem[] }).posts);
      setStatus("ready");
    } catch {
      if (!opts?.silent) {
        setStatus("error");
      }
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const openModal = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    setHeadings(readArticleHeadings());
    setOpen(true);
    if (status === "idle" || status === "error") {
      void loadPosts();
    } else if (status === "ready") {
      void loadPosts({ silent: true });
    }
  }, [loadPosts, status]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (next) {
        openModal();
      } else {
        setOpen(false);
      }
    },
    [openModal],
  );

  // 전역 키보드 단축키: Cmd+K / Ctrl+K 토글, 입력창 외부 / 열기
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) {
          setOpen(false);
        } else {
          openModal();
        }
        return;
      }
      if (
        !open &&
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableElement(e.target)
      ) {
        e.preventDefault();
        openModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, openModal]);

  const matchedPosts = useMemo(() => {
    const filtered = filterSearchPosts(posts, query);
    return filtered.slice(0, query.trim() ? 12 : 6);
  }, [posts, query]);

  const matchedHeadings = useMemo(
    () => filterHeadings(headings, query),
    [headings, query],
  );

  const matchedActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allActions = [
      {
        id: "posts",
        label: "Posts",
        hint: "전체 글 목록으로 이동",
        keywords: "posts home articles 글 목록 홈",
        icon: FileTextIcon,
        run: () => {
          setOpen(false);
          router.push("/");
        },
      },
      {
        id: "categories",
        label: "Categories",
        hint: "카테고리 색인으로 이동",
        keywords: "categories 카테고리",
        icon: FolderIcon,
        run: () => {
          setOpen(false);
          router.push("/categories");
        },
      },
      {
        id: "tags",
        label: "Tags",
        hint: "태그 색인으로 이동",
        keywords: "tags 태그",
        icon: TagIcon,
        run: () => {
          setOpen(false);
          router.push("/tags");
        },
      },
      {
        id: "theme",
        label: "Toggle theme",
        hint:
          resolvedTheme === "dark"
            ? "라이트 테마로 전환"
            : "다크 테마로 전환",
        keywords: "theme dark light mode 테마 다크 라이트",
        icon: resolvedTheme === "dark" ? SunIcon : MoonIcon,
        run: () => {
          setTheme(resolvedTheme === "dark" ? "light" : "dark");
          setOpen(false);
        },
      },
    ];
    if (!q) return allActions;
    return allActions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.keywords.includes(q),
    );
  }, [query, resolvedTheme, router, setTheme]);

  const flatEntries = useMemo<CommandEntry[]>(() => {
    const list: CommandEntry[] = [];
    for (const post of matchedPosts) {
      list.push({
        key: `post:${post.id}`,
        group: "articles",
        href: postHref(post),
      });
    }
    for (const heading of matchedHeadings) {
      list.push({
        key: `heading:${heading.id}`,
        group: "headings",
        headingId: heading.id,
      });
    }
    for (const action of matchedActions) {
      list.push({
        key: `action:${action.id}`,
        group: "actions",
        onSelect: action.run,
      });
    }
    return list;
  }, [matchedPosts, matchedHeadings, matchedActions]);

  const runEntry = (entry: CommandEntry | undefined) => {
    if (!entry) return;
    if (entry.group === "articles") {
      setOpen(false);
      router.push(entry.href);
    } else if (entry.group === "headings") {
      pendingHeadingIdRef.current = entry.headingId;
      setOpen(false);
    } else {
      entry.onSelect();
    }
  };

  const safeActiveIndex =
    flatEntries.length === 0 ? 0 : Math.min(activeIndex, flatEntries.length - 1);
  const activeKey = flatEntries[safeActiveIndex]?.key ?? null;

  useEffect(() => {
    if (!open || !activeKey) return;
    const node = itemRefs.current.get(activeKey);
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeKey]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatEntries.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatEntries.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + flatEntries.length) % flatEntries.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      runEntry(flatEntries[safeActiveIndex]);
    }
  };

  const entryIndexByKey = useMemo(() => {
    const map = new Map<string, number>();
    flatEntries.forEach((entry, idx) => map.set(entry.key, idx));
    return map;
  }, [flatEntries]);

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Search (⌘K)"
          className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-[12.5px] text-ink-muted transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <SearchIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden rounded border border-border-strong bg-sunken px-1.5 py-0.5 font-mono text-[10.5px] leading-none text-ink-muted sm:inline-flex">
            ⌘K
          </kbd>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--modal-backdrop)] backdrop-blur-[8px]" />
        <Dialog.Content
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            const headingId = pendingHeadingIdRef.current;
            if (!headingId) return;
            pendingHeadingIdRef.current = null;
            e.preventDefault();
            requestAnimationFrame(() => {
              const target = document.getElementById(headingId);
              if (!target) return;
              const reduced = window.matchMedia(
                "(prefers-reduced-motion: reduce)",
              ).matches;
              target.scrollIntoView({
                behavior: reduced ? "auto" : "smooth",
                block: "start",
              });
              window.history.replaceState(null, "", `#${headingId}`);
            });
          }}
          className="fixed top-[12vh] left-1/2 z-50 w-[min(92vw,580px)] -translate-x-1/2 overflow-hidden rounded-xl border border-border-strong bg-surface shadow-[var(--modal-shadow)] focus:outline-none"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Dialog.Description className="sr-only">
            글, 현재 페이지 소제목, 빠른 이동 항목을 검색합니다.
          </Dialog.Description>

          <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring">
            <SearchIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-ink-muted"
            />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                flatEntries.length > 0 ? optionId(safeActiveIndex) : undefined
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="글 제목, 태그, 현재 문서 소제목 검색..."
              aria-label="검색어 입력"
              className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                aria-label="검색어 지우기"
                className="inline-flex size-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
              >
                <XIcon aria-hidden="true" className="size-3.5" />
              </button>
            )}
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="검색 창 닫기"
                className="rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-ink-muted transition-colors hover:border-border-strong hover:text-ink-primary"
              >
                Esc
              </button>
            </Dialog.Close>
          </div>

          <div
            id={listboxId}
            role="listbox"
            aria-label="검색 결과"
            className="max-h-[min(60vh,420px)] overflow-y-auto p-2"
          >
            {/* Articles group */}
            {(status !== "ready" || flatEntries.length > 0) && (
              <div
                role="group"
                aria-labelledby={`${listboxId}-group-articles`}
                className="mb-2"
              >
                <p
                  id={`${listboxId}-group-articles`}
                  role="presentation"
                  className="px-2.5 py-1.5 font-mono text-[11px] text-ink-muted"
                >
                  Articles
                </p>

                {status === "loading" && (
                  <p className="px-2.5 py-3 text-xs text-ink-muted">
                    글 목록을 불러오는 중입니다...
                  </p>
                )}

                {status === "error" && (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-danger-border bg-danger-soft px-3 py-2.5 text-xs text-danger">
                    <span>글 목록을 불러오지 못했습니다.</span>
                    <button
                      type="button"
                      onClick={() => void loadPosts()}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-danger-border px-2 py-1 font-medium text-danger transition-colors hover:bg-surface"
                    >
                      <RotateCwIcon aria-hidden="true" className="size-3" />
                      Retry
                    </button>
                  </div>
                )}

                {status === "ready" &&
                  matchedPosts.length === 0 &&
                  flatEntries.length > 0 && (
                    <p className="px-2.5 py-2.5 text-xs text-ink-muted">
                      일치하는 글이 없습니다.
                    </p>
                  )}

                {status === "ready" && matchedPosts.length > 0 && (
                  <ul role="presentation" className="space-y-0.5">
                    {matchedPosts.map((post) => {
                      const key = `post:${post.id}`;
                      const idx = entryIndexByKey.get(key) ?? -1;
                      const active = key === activeKey;
                      return (
                        <li key={key} role="presentation">
                          <button
                            id={optionId(idx)}
                            ref={(el) => {
                              if (el) itemRefs.current.set(key, el);
                              else itemRefs.current.delete(key);
                            }}
                            type="button"
                            tabIndex={-1}
                            role="option"
                            aria-selected={active}
                            onMouseEnter={() => {
                              if (idx >= 0) setActiveIndex(idx);
                            }}
                            onClick={() => runEntry(flatEntries[idx])}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left transition-colors",
                              active
                                ? "bg-accent-soft text-ink-primary"
                                : "text-ink-body hover:bg-surface-hover",
                            )}
                          >
                            <span className="block min-w-0">
                              <span className="block truncate text-[13.5px] font-medium text-ink-primary">
                                {post.title}
                              </span>
                              {post.description && (
                                <span className="block truncate text-xs text-ink-muted">
                                  {post.description}
                                </span>
                              )}
                            </span>
                            <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-ink-muted">
                              {post.category && (
                                <span className="hidden rounded border border-border bg-sunken px-1.5 py-0.5 text-[10.5px] text-ink-body sm:inline">
                                  {post.category}
                                </span>
                              )}
                              <span>{formatMonth(post.date)}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* On this page group */}
            {matchedHeadings.length > 0 && (
              <div
                role="group"
                aria-labelledby={`${listboxId}-group-headings`}
                className="mb-2 border-t border-border pt-2"
              >
                <p
                  id={`${listboxId}-group-headings`}
                  role="presentation"
                  className="px-2.5 py-1.5 font-mono text-[11px] text-ink-muted"
                >
                  On this page
                </p>
                <ul role="presentation" className="space-y-0.5">
                  {matchedHeadings.map((heading) => {
                    const key = `heading:${heading.id}`;
                    const idx = entryIndexByKey.get(key) ?? -1;
                    const active = key === activeKey;
                    return (
                      <li key={key} role="presentation">
                        <button
                          id={optionId(idx)}
                          ref={(el) => {
                            if (el) itemRefs.current.set(key, el);
                            else itemRefs.current.delete(key);
                          }}
                          type="button"
                          tabIndex={-1}
                          role="option"
                          aria-selected={active}
                          onMouseEnter={() => {
                            if (idx >= 0) setActiveIndex(idx);
                          }}
                          onClick={() => runEntry(flatEntries[idx])}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors",
                            heading.depth === 3 && "pl-5",
                            active
                              ? "bg-accent-soft text-ink-primary"
                              : "text-ink-body hover:bg-surface-hover",
                          )}
                        >
                          <HashIcon
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-ink-muted"
                          />
                          <span className="truncate">{heading.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Actions group */}
            {matchedActions.length > 0 && (
              <div
                role="group"
                aria-labelledby={`${listboxId}-group-actions`}
                className="border-t border-border pt-2"
              >
                <p
                  id={`${listboxId}-group-actions`}
                  role="presentation"
                  className="px-2.5 py-1.5 font-mono text-[11px] text-ink-muted"
                >
                  Actions
                </p>
                <ul role="presentation" className="space-y-0.5">
                  {matchedActions.map((action) => {
                    const key = `action:${action.id}`;
                    const idx = entryIndexByKey.get(key) ?? -1;
                    const active = key === activeKey;
                    const Icon = action.icon;
                    return (
                      <li key={key} role="presentation">
                        <button
                          id={optionId(idx)}
                          ref={(el) => {
                            if (el) itemRefs.current.set(key, el);
                            else itemRefs.current.delete(key);
                          }}
                          type="button"
                          tabIndex={-1}
                          role="option"
                          aria-selected={active}
                          onMouseEnter={() => {
                            if (idx >= 0) setActiveIndex(idx);
                          }}
                          onClick={() => runEntry(flatEntries[idx])}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors",
                            active
                              ? "bg-accent-soft text-ink-primary"
                              : "text-ink-body hover:bg-surface-hover",
                          )}
                        >
                          <span className="flex items-center gap-2 font-medium text-ink-primary">
                            <Icon
                              aria-hidden="true"
                              className="size-3.5 text-ink-muted"
                            />
                            {action.label}
                          </span>
                          <span className="text-xs text-ink-muted">
                            {action.hint}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {status === "ready" && flatEntries.length === 0 && (
              <p className="px-2.5 py-6 text-center text-xs text-ink-muted">
                검색 결과가 없습니다.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border bg-sunken px-3.5 py-2 font-mono text-[11px] text-ink-muted">
            <span>↑↓ 이동 · Enter 선택 · Esc 닫기</span>
            <span>/ 로 빠른 열기</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
