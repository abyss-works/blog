"use client";

import { useEffect, useState } from "react";

interface ReadingProgressProps {
  variant: "rail" | "bar";
}

function computeProgress(): number {
  if (typeof window === "undefined") return 0;
  const article = document.getElementById("article-content");
  if (!article) return 0;

  if (window.scrollY <= 0) return 0;
  const docEl = document.documentElement;
  if (window.scrollY + window.innerHeight >= docEl.scrollHeight - 4) {
    return 100;
  }

  const rect = article.getBoundingClientRect();
  const articleTop = rect.top + window.scrollY;
  const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.6);
  const scrolled = window.scrollY - Math.max(0, articleTop - 84);
  const ratio = Math.max(0, Math.min(1, scrolled / total));
  return Math.round(ratio * 100);
}

export function ReadingProgress({ variant }: ReadingProgressProps) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      setPct(computeProgress());
    };

    const onScrollOrResize = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (variant === "bar") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[52px] right-0 left-0 z-30 h-[2px] bg-transparent min-[960px]:hidden"
      >
        <div
          className="h-full bg-accent transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
    );
  }

  return (
    <div className="rounded-[10px] border border-border bg-surface p-3.5">
      <div className="flex items-center justify-between gap-2 text-[11.5px]">
        <span className="text-ink-muted">Reading progress</span>
        <span className="font-mono font-medium text-ink-primary tabular-nums">
          {pct}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="읽기 진행률"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full bg-accent transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
