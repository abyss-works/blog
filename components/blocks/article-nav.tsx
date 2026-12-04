import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import type { BlogPost } from "@/types/blog";
import { cn, postHref } from "@/lib/utils";

interface ArticleNavProps {
  /** 더 오래된 글 */
  prev: BlogPost | null;
  /** 더 새 글 */
  next: BlogPost | null;
}

function NavCard({
  post,
  label,
  align,
}: {
  post: BlogPost;
  label: string;
  align: "left" | "right";
}) {
  const isRight = align === "right";
  return (
    <Link
      href={postHref(post)}
      className={cn(
        "group flex min-w-0 flex-col gap-1.5 rounded-[10px] border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isRight && "items-end text-right sm:col-start-2",
      )}
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-ink-muted transition-colors group-hover:text-accent">
        {!isRight && <ArrowLeftIcon aria-hidden="true" className="size-3" />}
        <span>{label}</span>
        {isRight && <ArrowRightIcon aria-hidden="true" className="size-3" />}
      </span>
      <span className="line-clamp-2 text-[14px] leading-snug font-medium text-ink-primary">
        {post.title}
      </span>
    </Link>
  );
}

export function ArticleNav({ prev, next }: ArticleNavProps) {
  if (!prev && !next) return null;

  return (
    <nav
      aria-label="이전·다음 글"
      className="mt-16 grid gap-4 border-t border-border pt-8 sm:grid-cols-2"
    >
      {prev && <NavCard post={prev} label="Previous" align="left" />}
      {next && <NavCard post={next} label="Next" align="right" />}
    </nav>
  );
}
