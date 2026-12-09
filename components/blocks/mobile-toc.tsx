"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import type { Heading } from "@/lib/markdown";
import { cn } from "@/lib/utils";

interface MobileTocProps {
  headings: Heading[];
}

export function MobileToc({ headings }: MobileTocProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (headings.length < 2) return null;

  return (
    <nav
      aria-label="모바일 목차"
      className="mb-8 rounded-[10px] border border-border bg-surface min-[960px]:hidden"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] font-medium text-ink-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-[10px]"
      >
        <span className="flex items-center gap-2">
          <span>On this page</span>
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">
            {headings.length}
          </span>
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-ink-muted transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <ul
          id={panelId}
          className="space-y-1 border-t border-border px-4 py-3 text-[13px]"
        >
          {headings.map((heading) => (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                onClick={() => setOpen(false)}
                className={cn(
                  "block rounded py-1 text-ink-body transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  heading.depth === 3 && "pl-3.5 text-[12.5px] text-ink-muted",
                )}
              >
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
