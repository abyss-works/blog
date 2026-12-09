"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <Container size="narrow" className="pb-20">
      <PageHeader
        title="Something went wrong"
        meta={<span className="font-mono tabular-nums">500</span>}
        description="페이지를 불러오는 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도하거나 글 목록으로 이동해 주세요."
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={reset}>
          Retry
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Posts</Link>
        </Button>
      </div>
    </Container>
  );
}
