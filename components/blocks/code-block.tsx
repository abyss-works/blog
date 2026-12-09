"use client";

import { useRef } from "react";
import { CheckIcon, CopyIcon, TerminalIcon } from "lucide-react";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  language?: string;
  title?: string;
  children: React.ReactNode;
}

export function CodeBlock({ language, title, children }: CodeBlockProps) {
  const { copied, copy } = useCopyFeedback();
  const preRef = useRef<HTMLPreElement>(null);

  function handleCopy() {
    const text = preRef.current?.textContent ?? "";
    void copy(text);
  }

  const headerLabel = title || language || "code";

  return (
    <div className="my-6 overflow-hidden rounded-[10px] border border-[var(--code-border)] bg-[var(--code-bg)] text-[var(--code-ink)]">
      <div className="flex h-[38px] items-center justify-between border-b border-[var(--code-border)] bg-[var(--code-header)] px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <TerminalIcon
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-[var(--code-muted)]"
          />
          <span className="truncate font-mono text-[12px] text-[var(--code-tab)]">
            {headerLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {title && language && (
            <span className="hidden rounded border border-[var(--code-btn-border)] bg-[var(--code-btn-bg)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--code-muted)] sm:inline">
              {language}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "복사됨" : "코드 복사"}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-[6px] border px-2 font-mono text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              copied
                ? "border-[var(--code-copied-border)] bg-[var(--code-copied-bg)] text-[var(--code-copied-ink)]"
                : "border-[var(--code-btn-border)] bg-[var(--code-btn-bg)] text-[var(--code-btn-ink)] hover:bg-[var(--code-btn-bg-hover)] hover:text-[var(--code-btn-ink-hover)]",
            )}
          >
            {copied ? (
              <CheckIcon aria-hidden="true" className="size-3" />
            ) : (
              <CopyIcon aria-hidden="true" className="size-3" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "코드를 복사했습니다." : ""}
      </span>
      <div className="code-surface">
        <pre
          ref={preRef}
          className="overflow-x-auto px-4 py-3.5 text-[13px] leading-[1.66]"
        >
          {children}
        </pre>
      </div>
    </div>
  );
}
