"use client";

import "./globals.css";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="ko" className="dark">
      <body className="flex min-h-screen flex-col bg-canvas text-ink-primary font-sans antialiased">
        <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-4 py-20 sm:px-6">
          <div className="rounded-lg border border-border bg-surface p-8">
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-primary">
              Something went wrong
            </h1>
            <p className="mt-2 font-mono text-xs tabular-nums text-ink-muted">
              500
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-body">
              화면을 표시하는 중 예상하지 못한 오류가 발생했습니다. 다시 시도하거나 첫 화면으로 이동해 주세요.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-9 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Retry
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 루트 레이아웃 복구 경계에서는 전체 문서 이동을 사용한다. */}
              <a
                href="/"
                className="inline-flex h-9 items-center justify-center rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Posts
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
