"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/markdown";
import { cn } from "@/lib/utils";

interface TocProps {
  headings: Heading[];
}

/** 글 목차. 넓은 화면에서 본문 우측에 고정되며 스크롤 위치에 따라 활성 항목을 갱신한다. */
export function Toc({ headings }: TocProps) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  useEffect(() => {
    if (headings.length === 0) return;

    let rafId = 0;

    const updateActive = () => {
      rafId = 0;
      const nodes = document.querySelectorAll<HTMLElement>(
        "#article-content h2[id], #article-content h3[id]",
      );
      if (nodes.length === 0) return;

      let current = headings[0]?.id ?? "";
      for (const el of nodes) {
        if (el.getBoundingClientRect().top <= 130) {
          current = el.id;
        } else {
          break;
        }
      }
      setActiveId(current);
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label="목차">
      <p className="mb-2.5 text-[11.5px] font-medium text-ink-muted">
        On this page
      </p>
      <ul className="flex flex-col border-l border-border">
        {headings.map((h) => {
          const isActive = activeId === h.id;
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l py-1.5 leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm",
                  h.depth === 3 ? "pl-6 text-[11.75px]" : "pl-3.5 text-[12.5px]",
                  isActive
                    ? "border-l-accent font-medium text-accent"
                    : "border-l-transparent text-ink-muted hover:border-l-border-strong hover:text-ink-primary",
                )}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
