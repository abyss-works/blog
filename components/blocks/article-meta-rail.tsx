import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import { categoryHref, formatMonth } from "@/lib/utils";
import { CopyLinkButton } from "@/components/blocks/copy-link-button";

interface ArticleMetaRailProps {
  post: BlogPost;
}

export function ArticleMetaRail({ post }: ArticleMetaRailProps) {
  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
        Posts
      </Link>

      <dl className="space-y-3.5 border-y border-border py-4 text-[12.5px]">
        <div>
          <dt className="text-[11px] text-ink-muted">Published</dt>
          <dd className="mt-0.5 font-mono text-ink-primary tabular-nums">
            <time dateTime={post.date}>{formatMonth(post.date)}</time>
          </dd>
        </div>

        {post.category && (
          <div>
            <dt className="text-[11px] text-ink-muted">Category</dt>
            <dd className="mt-0.5">
              <Link
                href={categoryHref(post.category)}
                className="font-medium text-accent transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
              >
                {post.category}
              </Link>
            </dd>
          </div>
        )}

        {post.readingMinutes ? (
          <div>
            <dt className="text-[11px] text-ink-muted">Reading time</dt>
            <dd className="mt-0.5 font-mono text-ink-primary tabular-nums">
              {post.readingMinutes} min
            </dd>
          </div>
        ) : null}

        <div>
          <dt className="text-[11px] text-ink-muted">Slug</dt>
          <dd className="mt-0.5 break-all font-mono text-[11.5px] leading-snug text-ink-body">
            {post.slug ?? post.id}
          </dd>
        </div>
      </dl>

      <CopyLinkButton />
    </div>
  );
}
