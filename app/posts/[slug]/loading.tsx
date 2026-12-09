export default function PostLoading() {
  return (
    <div
      className="mx-auto max-w-[1120px] px-4 pt-10 pb-28 sm:px-6"
      aria-busy="true"
      aria-label="글을 불러오는 중입니다"
    >
      <div className="grid grid-cols-1 items-start justify-center gap-8 min-[960px]:grid-cols-[minmax(0,680px)_200px] min-[1160px]:grid-cols-[160px_minmax(0,680px)_210px] min-[1160px]:justify-between">
        <div className="hidden flex-col gap-3 min-[1160px]:flex">
          <div className="h-4 w-20 rounded bg-sunken motion-safe:animate-pulse" />
          <div className="h-4 w-24 rounded bg-sunken motion-safe:animate-pulse" />
          <div className="h-4 w-16 rounded bg-sunken motion-safe:animate-pulse" />
        </div>

        <div className="mx-auto w-full max-w-[680px] space-y-6">
          <div className="space-y-3 border-b border-border pb-6">
            <div className="h-9 w-5/6 rounded-md bg-surface motion-safe:animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-sunken motion-safe:animate-pulse" />
          </div>
          <div className="space-y-3">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-4 w-full rounded bg-surface motion-safe:animate-pulse"
              />
            ))}
          </div>
        </div>

        <div className="hidden flex-col gap-3 min-[960px]:flex">
          <div className="h-4 w-24 rounded bg-sunken motion-safe:animate-pulse" />
          <div className="h-3.5 w-36 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-3.5 w-32 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-3.5 w-28 rounded bg-surface motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
