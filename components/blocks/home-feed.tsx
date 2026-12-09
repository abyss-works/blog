"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { BlogPost, Count } from "@/types/blog";
import type { Heading } from "@/lib/markdown";
import { FeaturedSpotlight } from "@/components/blocks/featured-spotlight";
import { PostStream } from "@/components/blocks/post-stream";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

interface HomeFeedProps {
  posts: BlogPost[];
  categories: Count[];
  featuredHeadings: Heading[];
  initialCategory?: string | null;
  initialPage?: number;
}

function buildFeedUrl(category: string | null, page: number): string {
  const params = new URLSearchParams();
  if (category !== null) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

export function HomeFeed({
  posts,
  categories,
  featuredHeadings,
  initialCategory = null,
  initialPage = 1,
}: HomeFeedProps) {
  const router = useRouter();
  const validInitialCategory =
    initialCategory !== null &&
    categories.some((cat) => cat.name === initialCategory)
      ? initialCategory
      : null;
  const normalizedInitialPage = Math.max(1, initialPage);

  // null은 전체(All) 선택을 뜻하며 소문자 "all" 카테고리와의 충돌을 막는다.
  const [selected, setSelected] = useState<string | null>(validInitialCategory);
  const [page, setPage] = useState<number>(normalizedInitialPage);
  const [prevProps, setPrevProps] = useState({
    category: validInitialCategory,
    page: normalizedInitialPage,
  });

  if (
    prevProps.category !== validInitialCategory ||
    prevProps.page !== normalizedInitialPage
  ) {
    setPrevProps({
      category: validInitialCategory,
      page: normalizedInitialPage,
    });
    setSelected(validInitialCategory);
    setPage(normalizedInitialPage);
  }
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const tabs: Array<{ key: string | null; label: string; count: number }> = [
    { key: null, label: "All", count: posts.length },
    ...categories.map((cat) => ({
      key: cat.name,
      label: cat.name,
      count: cat.count,
    })),
  ];

  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => t.key === selected),
  );
  const panelId = `${baseId}-panel`;
  const activeTabId = `${baseId}-tab-${activeIndex}`;

  const filteredPosts =
    selected === null
      ? posts
      : posts.filter((post) => post.category === selected);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const visiblePosts = filteredPosts.slice(startIdx, startIdx + PAGE_SIZE);

  function selectCategory(nextCategory: string | null) {
    setSelected(nextCategory);
    setPage(1);
    router.replace(buildFeedUrl(nextCategory, 1), { scroll: false });
  }

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    router.replace(buildFeedUrl(selected, clamped), { scroll: false });
  }

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === -1) return;

    e.preventDefault();
    selectCategory(tabs[next].key);
    tabRefs.current[next]?.focus();
  }

  return (
    <>
      {posts.length > 0 ? (
        <FeaturedSpotlight post={posts[0]} headings={featuredHeadings} />
      ) : (
        <header className="mt-7 border-b border-border pb-6 sm:mt-9">
          <h1 className="text-[clamp(1.5rem,2.8vw,1.875rem)] leading-tight font-semibold tracking-[-0.03em] text-ink-primary">
            Posts
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            아직 발행된 글이 없습니다.
          </p>
        </header>
      )}

      <section aria-label="글 목록" className="mt-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          {/* 수평 스크롤 시 포커스 링이 잘리지 않도록 좌우·상하 여유 패딩을 둔다. */}
          <div
            role="tablist"
            aria-label="카테고리 필터"
            className="-mx-1 flex max-w-full items-center gap-1 overflow-x-auto p-1"
          >
            {tabs.map((tab, idx) => {
              const active = idx === activeIndex;
              const tabId = `${baseId}-tab-${idx}`;
              return (
                <button
                  key={tab.key ?? "__all__"}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={panelId}
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectCategory(tab.key)}
                  onKeyDown={(e) => handleKeyDown(e, activeIndex)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[13px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-accent-border bg-accent-soft font-medium text-accent-soft-ink"
                      : "border-transparent bg-transparent text-ink-muted hover:border-border hover:bg-surface hover:text-ink-primary",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "font-mono text-[11px] tabular-nums",
                      active ? "text-accent-soft-ink" : "text-ink-muted",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div id={panelId} role="tabpanel" aria-labelledby={activeTabId}>
          <PostStream
            posts={visiblePosts}
            emptyText={
              selected === null
                ? "아직 글이 없습니다."
                : "이 카테고리의 글이 없습니다."
            }
          />
        </div>

        {filteredPosts.length > PAGE_SIZE && (
          <nav
            aria-label="페이지 이동"
            className="mt-8 flex items-center justify-between border-t border-border pt-5"
          >
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="inline-flex h-8 items-center rounded-md border border-border bg-surface px-3 text-[13px] text-ink-primary transition-colors hover:border-border-strong hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Previous
            </button>
            <span className="font-mono text-xs tabular-nums text-ink-muted">
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="inline-flex h-8 items-center rounded-md border border-border bg-surface px-3 text-[13px] text-ink-primary transition-colors hover:border-border-strong hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </>
  );
}
