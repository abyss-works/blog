"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon, TerminalIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  language?: string;
  children: React.ReactNode;
}

export function CodeBlock({ language, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    const text = preRef.current?.textContent ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (!mountedRef.current) return;
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (mountedRef.current) setCopied(false);
      }, 1800);
    } catch {
      // 클립보드 권한이 거부된 환경에서는 상태를 바꾸지 않는다.
    }
  }

  return (
    <div className="my-6 overflow-hidden rounded-[10px] border border-[var(--code-border)] bg-[var(--code-bg)] text-[var(--code-ink)]">
      <div className="flex h-[38px] items-center justify-between border-b border-[var(--code-border)] bg-[var(--code-header)] px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <TerminalIcon
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-[var(--code-muted)]"
          />
          <span className="truncate font-mono text-[12px] text-[var(--code-tab)]">
            {language || "code"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {language && (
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
