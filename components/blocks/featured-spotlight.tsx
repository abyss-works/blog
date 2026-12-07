import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import type { Heading } from "@/lib/markdown";
import { categoryHref, formatMonth, postHref, tagHref } from "@/lib/utils";

interface FeaturedSpotlightProps {
  post: BlogPost;
  headings: Heading[];
}

export function FeaturedSpotlight({ post, headings }: FeaturedSpotlightProps) {
  const href = postHref(post);

  return (
    <section
      aria-label="최신 대표 글"
      className="mt-7 overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--surface-elevation)] sm:mt-9"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[7fr_5fr]">
        {/* Left: primary post details */}
        <div className="flex flex-col justify-between gap-6 p-6 sm:p-8">
          <div>
            <h1 className="text-[clamp(1.5rem,2.6vw,2.0625rem)] leading-[1.24] font-semibold tracking-[-0.03em] text-ink-primary">
              <Link
                href={href}
                className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
              >
                {post.title}
              </Link>
            </h1>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12.5px] text-ink-muted">
              <time
                dateTime={post.date}
                className="font-mono tabular-nums text-ink-muted"
              >
                {formatMonth(post.date)}
              </time>
              {post.category && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    href={categoryHref(post.category)}
                    className="inline-flex items-center rounded-md border border-accent-border bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent-soft-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {post.category}
                  </Link>
                </>
              )}
              {post.readingMinutes != null && post.readingMinutes > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {post.readingMinutes} min
                  </span>
                </>
              )}
            </div>

            {post.description && (
              <p className="mt-4 max-w-[58ch] text-[15px] leading-[1.76] text-ink-body">
                {post.description}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4">
            {post.tags.length > 0 && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-[11.5px] text-ink-muted">
                {post.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={tagHref(tag)}
                      className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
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

            <div>
              <Link
                href={href}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-[13.5px] font-medium text-accent-ink transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Read article
                <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right: protective dot-mat with always-dark article outline canvas */}
        <div className="dot-mat flex flex-col justify-between gap-3 border-t border-border p-5 sm:p-6 lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-ink-muted">
            <span>Article outline</span>
            <span className="tabular-nums">
              {headings.length > 0 ? `${headings.length} sections` : formatMonth(post.date)}
            </span>
          </div>

          <div className="flex-1 rounded-lg border border-code-border bg-code-bg p-4 text-code-ink">
            {headings.length > 0 ? (
              <ol className="space-y-2">
                {headings.map((heading, idx) => (
                  <li key={heading.id}>
                    <Link
                      href={`${href}#${heading.id}`}
                      className="group flex items-baseline gap-3 rounded px-1.5 py-1 text-[13px] leading-snug transition-colors hover:bg-[var(--code-btn-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-code-muted">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate text-code-ink transition-colors group-hover:text-[var(--code-btn-ink-hover)]">
                        {heading.text}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <dl className="space-y-2.5 font-mono text-[12px]">
                <div className="flex items-baseline justify-between gap-4 border-b border-code-border pb-2">
                  <dt className="text-code-muted">Date</dt>
                  <dd className="tabular-nums text-code-ink">
                    <time dateTime={post.date}>{formatMonth(post.date)}</time>
                  </dd>
                </div>
                {post.category && (
                  <div className="flex items-baseline justify-between gap-4 border-b border-code-border pb-2">
                    <dt className="text-code-muted">Category</dt>
                    <dd className="truncate text-code-ink">{post.category}</dd>
                  </div>
                )}
                {post.readingMinutes != null && post.readingMinutes > 0 && (
                  <div className="flex items-baseline justify-between gap-4 border-b border-code-border pb-2">
                    <dt className="text-code-muted">Reading</dt>
                    <dd className="tabular-nums text-code-ink">
                      {post.readingMinutes} min
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-code-muted">Id</dt>
                  <dd className="truncate text-code-ink">{post.id}</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
