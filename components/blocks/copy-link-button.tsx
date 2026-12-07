"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, Link2Icon } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyLinkButtonProps {
  compact?: boolean;
  className?: string;
}

export function CopyLinkButton({ compact = false, className }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);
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
    const url = window.location.href.split("#")[0];
    try {
      await navigator.clipboard.writeText(url);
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
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "링크 복사됨" : "글 링크 복사"}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          compact
            ? "h-7 px-2 text-[11.5px]"
            : "h-8 w-full justify-center px-2.5 text-[12px]",
          copied
            ? "border-ok-border bg-ok-soft text-ok"
            : "border-border bg-surface text-ink-muted hover:border-border-strong hover:bg-surface-hover hover:text-ink-primary",
          className,
        )}
      >
        {copied ? (
          <CheckIcon aria-hidden="true" className="size-3.5 shrink-0" />
        ) : (
          <Link2Icon aria-hidden="true" className="size-3.5 shrink-0" />
        )}
        <span>{copied ? "Copied" : compact ? "Copy" : "Copy link"}</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "글 링크를 복사했습니다." : ""}
      </span>
    </>
  );
}
