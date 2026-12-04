import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import { categoryHref, formatMonth, tagHref } from "@/lib/utils";
import { CopyLinkButton } from "@/components/blocks/copy-link-button";

interface ArticleHeaderProps {
  post: BlogPost;
}

export function ArticleHeader({ post }: ArticleHeaderProps) {
  return (
    <header className="mb-9 border-b border-border pb-7">
      {/* 1160px 미만에서는 좌측 메타 레일을 상단 요약 메타 바로 축약한다 */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 min-[1160px]:hidden">
        <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] text-ink-muted">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-medium text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
            Posts
          </Link>
          <span aria-hidden="true" className="text-border-strong">
            ·
          </span>
          <time
            dateTime={post.date}
            className="font-mono text-[12px] tabular-nums"
          >
            {formatMonth(post.date)}
          </time>
          {post.category && (
            <>
              <span aria-hidden="true" className="text-border-strong">
                ·
              </span>
              <Link
                href={categoryHref(post.category)}
                className="font-medium text-accent transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
              >
                {post.category}
              </Link>
            </>
          )}
          {post.readingMinutes ? (
            <>
              <span aria-hidden="true" className="text-border-strong">
                ·
              </span>
              <span className="font-mono text-[12px] tabular-nums">
                {post.readingMinutes} min
              </span>
            </>
          ) : null}
        </div>
        <CopyLinkButton compact />
      </div>

      <h1 className="text-[clamp(1.625rem,3.2vw,2.15rem)] leading-[1.24] font-semibold tracking-[-0.035em] text-balance break-words text-ink-primary">
        {post.title}
      </h1>

      {post.description && (
        <p className="mt-3.5 text-[16px] leading-[1.72] text-ink-body">
          {post.description}
        </p>
      )}

      {post.tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={tagHref(tag)}
                className="inline-flex items-center rounded-md border border-border bg-surface px-2.5 py-0.5 font-mono text-[11.5px] text-ink-muted transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span aria-hidden="true" className="mr-0.5 text-ink-muted">
                  #
                </span>
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
