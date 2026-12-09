import Link from "next/link";
import type { BlogPost } from "@/types/blog";
import { formatMonth, postHref } from "@/lib/utils";

interface RelatedPostsProps {
  posts: BlogPost[];
}

export function RelatedPosts({ posts }: RelatedPostsProps) {
  if (posts.length === 0) return null;

  return (
    <section
      aria-label="관련 글"
      className="mt-14 border-t border-border pt-8"
    >
      <h2 className="mb-4 text-[14px] font-semibold text-ink-primary">
        Related posts
      </h2>
      <ul className="divide-y divide-border border-y border-border">
        {posts.map((post) => (
          <li key={post.id}>
            <Link
              href={postHref(post)}
              className="group flex flex-col gap-1 py-3.5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 sm:px-2"
            >
              <span className="min-w-0 truncate text-[14.5px] font-medium text-ink-primary transition-colors group-hover:text-accent">
                {post.title}
              </span>
              <span className="flex shrink-0 items-center gap-2.5 font-mono text-[11.5px] tabular-nums text-ink-muted">
                {post.category && (
                  <span className="text-ink-body">{post.category}</span>
                )}
                <time dateTime={post.date}>{formatMonth(post.date)}</time>
                {post.readingMinutes !== undefined && (
                  <span>{post.readingMinutes} min</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
