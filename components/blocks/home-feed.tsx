"use client";

import { useId, useRef, useState } from "react";
import type { BlogPost, Count } from "@/types/blog";
import type { Heading } from "@/lib/markdown";
import { FeaturedSpotlight } from "@/components/blocks/featured-spotlight";
import { PostStream } from "@/components/blocks/post-stream";
import { cn } from "@/lib/utils";

interface HomeFeedProps {
  posts: BlogPost[];
  categories: Count[];
  featuredHeadings: Heading[];
}

export function HomeFeed({
  posts,
  categories,
  featuredHeadings,
}: HomeFeedProps) {
  // null은 전체(All) 선택을 뜻하며 소문자 "all" 카테고리와의 충돌을 막는다.
  const [selected, setSelected] = useState<string | null>(null);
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

  const visiblePosts =
    selected === null
      ? posts
      : posts.filter((post) => post.category === selected);

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === -1) return;

    e.preventDefault();
    setSelected(tabs[next].key);
    tabRefs.current[next]?.focus();
  }

  if (posts.length === 0) {
    return (
      <section className="py-12">
        <header className="mb-7 border-b border-border pb-6">
          <h1 className="text-[clamp(1.5rem,2.8vw,1.875rem)] leading-tight font-semibold tracking-[-0.03em] text-ink-primary">
            Posts
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            아직 발행된 글이 없습니다.
          </p>
        </header>
      </section>
    );
  }

  return (
    <>
      <FeaturedSpotlight post={posts[0]} headings={featuredHeadings} />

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
                  onClick={() => setSelected(tab.key)}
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
      </section>
    </>
  );
}
