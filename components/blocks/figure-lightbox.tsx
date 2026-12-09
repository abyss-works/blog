"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import { Maximize2Icon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { isSafeImageSrc } from "@/lib/markdown";
import { cn } from "@/lib/utils";

const MIN_SCALE = 0.75;
const MAX_SCALE = 2.25;
const SCALE_STEP = 0.25;

interface FigureLightboxProps {
  src: string;
  alt?: string;
  title?: string;
}

export function FigureLightbox({ src, alt, title }: FigureLightboxProps) {
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const imgRef = useRef<HTMLImageElement>(null);
  const [baseSize, setBaseSize] = useState<{ w: number; h: number } | null>(
    null,
  );

  const ensureBaseSize = useCallback(() => {
    if (baseSize) return;
    const rect = imgRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      setBaseSize({ w: rect.width / scale, h: rect.height / scale });
    }
  }, [baseSize, scale]);

  const zoomIn = useCallback(() => {
    ensureBaseSize();
    setScale((prev) => Math.min(MAX_SCALE, Math.round((prev + SCALE_STEP) * 100) / 100));
  }, [ensureBaseSize]);

  const zoomOut = useCallback(() => {
    ensureBaseSize();
    setScale((prev) => Math.max(MIN_SCALE, Math.round((prev - SCALE_STEP) * 100) / 100));
  }, [ensureBaseSize]);

  const resetZoom = useCallback(() => {
    setScale(1);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        zoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        resetZoom();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, zoomIn, zoomOut, resetZoom]);

  if (!isSafeImageSrc(src)) {
    return alt ? <span className="text-sm text-ink-muted">{alt}</span> : null;
  }

  const explicitCaption = title?.trim() || "";
  const lightboxLabel = explicitCaption || alt?.trim() || "Image";
  const isLightOnly = src.endsWith("#gh-light-mode-only");
  const isDarkOnly = src.endsWith("#gh-dark-mode-only");
  const themeVisibilityClass = isLightOnly
    ? "dark:hidden"
    : isDarkOnly
      ? "hidden dark:block"
      : undefined;

  function handleOpenChange(next: boolean) {
    setScale(1);
    if (!next) setBaseSize(null);
    setOpen(next);
  }

  return (
    <figure className={cn("my-7", themeVisibilityClass)}>
      <Dialog.Root open={open} onOpenChange={handleOpenChange}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label={
              lightboxLabel !== "Image"
                ? `${lightboxLabel} 확대 보기`
                : "이미지 확대 보기"
            }
            className="dot-mat group relative block w-full cursor-zoom-in overflow-hidden rounded-[12px] border border-border p-4 text-left transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 마크다운 외부·가변 크기 이미지 */}
            <img
              src={src}
              alt={alt ?? ""}
              loading="lazy"
              className="mx-auto max-h-[560px] w-auto max-w-full rounded-[8px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface/90 px-2 py-1 font-mono text-[11px] text-ink-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              <Maximize2Icon className="size-3" />
              Expand
            </span>
          </button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--lightbox-backdrop)] backdrop-blur-md" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[92vh] w-[min(94vw,1140px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[var(--code-btn-border)] bg-[var(--lightbox-stage)] text-[var(--code-btn-ink-hover)] shadow-[var(--modal-shadow)] focus:outline-none">
            <Dialog.Title className="sr-only">
              {lightboxLabel}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              확대된 이미지를 확인합니다. 플러스, 마이너스, 0 키로 배율을 조절하고 Esc 키로 닫을 수 있습니다.
            </Dialog.Description>

            <div className="flex items-center justify-between gap-3 border-b border-[var(--code-btn-border)] bg-[var(--code-header)] px-4 py-2.5">
              <span className="truncate font-mono text-xs text-[var(--code-btn-ink)]">
                {lightboxLabel}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={zoomOut}
                  disabled={scale <= MIN_SCALE}
                  aria-label="축소"
                  className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--code-btn-border)] bg-[var(--code-btn-bg)] text-[var(--code-ink)] transition-colors hover:bg-[var(--code-btn-bg-hover)] hover:text-[var(--code-btn-ink-hover)] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MinusIcon aria-hidden="true" className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  aria-label="배율 100%로 초기화"
                  className="min-w-[54px] rounded-md border border-[var(--code-btn-border)] bg-[var(--code-btn-bg)] px-2 py-1 font-mono text-xs tabular-nums text-[var(--code-ink)] transition-colors hover:bg-[var(--code-btn-bg-hover)] hover:text-[var(--code-btn-ink-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {Math.round(scale * 100)}%
                </button>
                <button
                  type="button"
                  onClick={zoomIn}
                  disabled={scale >= MAX_SCALE}
                  aria-label="확대"
                  className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--code-btn-border)] bg-[var(--code-btn-bg)] text-[var(--code-ink)] transition-colors hover:bg-[var(--code-btn-bg-hover)] hover:text-[var(--code-btn-ink-hover)] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <PlusIcon aria-hidden="true" className="size-3.5" />
                </button>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="닫기"
                    className="ml-1 inline-flex h-7 items-center gap-1 rounded-md border border-[var(--code-btn-border)] bg-[var(--code-btn-bg)] px-2 font-mono text-xs text-[var(--code-ink)] transition-colors hover:bg-[var(--code-btn-bg-hover)] hover:text-[var(--code-btn-ink-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <XIcon aria-hidden="true" className="size-3.5" />
                    <span>Esc</span>
                  </button>
                </Dialog.Close>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 overflow-auto bg-[var(--lightbox-stage)] p-6">
              {/* eslint-disable-next-line @next/next/no-img-element -- 마크다운 외부·가변 크기 이미지 */}
              <img
                ref={imgRef}
                src={src}
                alt={alt ?? ""}
                onLoad={() => {
                  if (scale !== 1) return;
                  const rect = imgRef.current?.getBoundingClientRect();
                  if (rect && rect.width > 0 && rect.height > 0) {
                    setBaseSize({ w: rect.width, h: rect.height });
                  }
                }}
                style={
                  baseSize && scale !== 1
                    ? {
                        width: `${Math.round(baseSize.w * scale)}px`,
                        height: `${Math.round(baseSize.h * scale)}px`,
                        maxWidth: "none",
                        maxHeight: "none",
                      }
                    : undefined
                }
                className={cn(
                  "m-auto shrink-0 rounded-[8px]",
                  (scale === 1 || !baseSize) && "max-h-[72vh] w-auto max-w-full",
                )}
              />
            </div>

            {explicitCaption && (
              <p className="border-t border-[var(--code-btn-border)] bg-[var(--code-header)] px-4 py-2.5 text-center text-[13px] leading-relaxed text-[var(--code-btn-ink)]">
                {explicitCaption}
              </p>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {explicitCaption && (
        <figcaption className="mt-2.5 text-[13.5px] leading-[1.62] text-ink-muted">
          {explicitCaption}
        </figcaption>
      )}
    </figure>
  );
}
