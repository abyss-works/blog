import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import { categoryHref, formatMonth, postHref, tagHref } from "@/lib/utils";

interface PostStreamProps {
  posts: BlogPost[];
  emptyText: string;
}

/** 날짜·카테고리 메타 레일과 본문 요약으로 구성된 정적 글 목록 */
export function PostStream({ posts, emptyText }: PostStreamProps) {
  if (posts.length === 0) {
    return <p className="py-12 text-sm text-ink-muted">{emptyText}</p>;
  }

  return (
    <ul className="border-t border-border pb-16">
      {posts.map((post) => {
        const hasReadingMinutes =
          post.readingMinutes != null && post.readingMinutes > 0;
        return (
          <li
            key={post.id}
            className="border-b border-border transition-colors hover:bg-surface"
          >
            <article className="group relative grid grid-cols-1 gap-2 py-5 sm:grid-cols-[184px_minmax(0,1fr)] sm:gap-8 sm:px-3 sm:py-6">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 sm:flex-col sm:flex-nowrap sm:items-start sm:gap-1.5">
                <time
                  dateTime={post.date}
                  className="shrink-0 font-mono text-[12.5px] tabular-nums text-ink-muted transition-colors group-hover:text-ink-body"
                >
                  {formatMonth(post.date)}
                </time>
                {(post.category || hasReadingMinutes) && (
                  <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] text-ink-muted">
                    {post.category && (
                      <Link
                        href={categoryHref(post.category)}
                        className="relative z-10 max-w-full truncate font-medium text-accent-soft-ink transition-colors hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
                      >
                        {post.category}
                      </Link>
                    )}
                    {post.category && hasReadingMinutes && (
                      <span aria-hidden="true">·</span>
                    )}
                    {hasReadingMinutes && (
                      <span className="shrink-0 whitespace-nowrap font-mono text-[12px] tabular-nums">
                        {post.readingMinutes} min
                      </span>
                    )}
                  </div>
                )}
              </div>

            <div className="min-w-0">
              <div className="mb-1.5 flex items-start justify-between gap-3">
                <h2 className="text-[clamp(1.0625rem,1.8vw,1.25rem)] leading-[1.38] font-semibold tracking-[-0.02em] text-ink-primary transition-colors group-hover:text-accent">
                  {/* 행 전체를 덮는 링크: 카테고리·태그 링크와 중첩되지 않도록 제목에만 둔다 */}
                  <Link
                    href={postHref(post)}
                    className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:rounded-sm"
                  >
                    {post.title}
                  </Link>
                </h2>
                <ArrowUpRightIcon
                  aria-hidden="true"
                  className="mt-1 size-4 shrink-0 text-ink-muted opacity-0 transition-opacity group-hover:text-accent group-hover:opacity-100"
                />
              </div>

              {post.description && (
                <p className="mb-3 max-w-[64ch] text-[14.5px] leading-[1.74] text-ink-body line-clamp-2">
                  {post.description}
                </p>
              )}

              {post.tags.length > 0 && (
                <ul className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11.5px] text-ink-muted">
                  {post.tags.map((tag) => (
                    <li key={tag}>
                      <Link
                        href={tagHref(tag)}
                        className="relative z-10 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
                      >
                        <span aria-hidden="true" className="mr-0.5">
                          #
                        </span>
                        {tag}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        </li>
        );
      })}
    </ul>
  );
}
