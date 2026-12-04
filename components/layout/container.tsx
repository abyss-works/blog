import { cn } from "@/lib/utils";

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** wide: 1260px 스튜디오, default: 1080px 기본 셸, narrow: 720px 소개·폼·안내 */
  size?: "wide" | "default" | "narrow";
}

const SIZE_CLASS: Record<NonNullable<ContainerProps["size"]>, string> = {
  wide: "max-w-[1260px]",
  default: "max-w-[1080px]",
  narrow: "max-w-[720px]",
};

export function Container({
  size = "default",
  className,
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6", SIZE_CLASS[size], className)}
      {...props}
    />
  );
}
