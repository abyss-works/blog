"use client";

import { CheckIcon } from "lucide-react";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";

interface HeadingAnchorProps {
  id: string;
}

export function HeadingAnchor({ id }: HeadingAnchorProps) {
  const { copied, copy } = useCopyFeedback();

  function handleCopy() {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    window.history.replaceState(null, "", `#${id}`);
    void copy(url);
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
