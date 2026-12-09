import { Container } from "@/components/layout/container";

export default function Loading() {
  return (
    <Container
      className="py-12"
      aria-busy="true"
      aria-label="콘텐츠를 불러오는 중입니다"
    >
      <div className="grid gap-8 border-b border-border pb-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-9 w-4/5 rounded-md bg-surface motion-safe:animate-pulse" />
          <div className="h-4 w-full rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-surface motion-safe:animate-pulse" />
          <div className="flex gap-3 pt-2">
            <div className="h-6 w-20 rounded bg-sunken motion-safe:animate-pulse" />
            <div className="h-6 w-16 rounded bg-sunken motion-safe:animate-pulse" />
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="h-48 rounded-lg border border-border bg-surface motion-safe:animate-pulse" />
        </div>
      </div>

      <div className="divide-y divide-border pt-6">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="grid gap-3 py-6 sm:grid-cols-[184px_minmax(0,1fr)]"
          >
            <div className="h-4 w-28 rounded bg-sunken motion-safe:animate-pulse" />
            <div className="space-y-2.5">
              <div className="h-5 w-3/4 rounded bg-surface motion-safe:animate-pulse" />
              <div className="h-4 w-full rounded bg-sunken motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}
