"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon } from "lucide-react";

interface HeadingAnchorProps {
  id: string;
}

export function HeadingAnchor({ id }: HeadingAnchorProps) {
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
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    window.history.replaceState(null, "", `#${id}`);
    try {
      await navigator.clipboard.writeText(url);
      if (!mountedRef.current) return;
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (mountedRef.current) setCopied(false);
      }, 1800);
    } catch {
      // 클립보드 권한이 거부된 환경에서는 주소 해시만 갱신한다.
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "섹션 링크 복사됨" : "섹션 링크 복사"}
        className="inline-flex shrink-0 items-center font-mono text-[0.85em] font-normal text-ink-muted opacity-0 transition-opacity hover:text-accent group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
      >
        {copied ? (
          <CheckIcon aria-hidden="true" className="size-3.5 text-ok" />
        ) : (
          <span aria-hidden="true">#</span>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "섹션 링크를 복사했습니다." : ""}
      </span>
    </>
  );
}
