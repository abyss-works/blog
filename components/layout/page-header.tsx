import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** 제목 위에 놓을 상위 목록 뒤로가기 링크 */
  backLink?: { href: string; label: string };
  title: React.ReactNode;
  /** 제목 아래에 놓을 분류·수치 등의 메타 슬롯 */
  meta?: React.ReactNode;
  description?: React.ReactNode;
  /** 제목 오른쪽에 놓을 보조 정보나 액션 */
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  backLink,
  title,
  meta,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn("mb-7 border-b border-border pt-10 pb-6", className)}
    >
      {backLink && (
        <Link
          href={backLink.href}
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
          {backLink.label}
        </Link>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.5rem,2.8vw,1.875rem)] leading-tight font-semibold tracking-[-0.03em] text-ink-primary break-words">
            {title}
          </h1>
          {meta && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              {meta}
            </div>
          )}
          {description && (
            <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-ink-body">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 items-center gap-2 text-sm text-ink-muted">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
