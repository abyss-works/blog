import Link from "next/link";
import { getSession } from "@/lib/dal";
import { HeaderNav } from "@/components/layout/header-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { CommandSearch } from "@/components/layout/command-search";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export interface NavItem {
  href: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Posts" },
  { href: "/categories", label: "Categories" },
  { href: "/tags", label: "Tags" },
];

export async function SiteHeader() {
  // 계정 메뉴 표시만 결정한다. 인가는 각 진입점이 소유한다.
  const session = await getSession();
  const items = NAV_ITEMS;

  return (
    <header className="sticky top-0 z-40 h-[52px] border-b border-border bg-header backdrop-blur-md">
      <div className="mx-auto flex h-full w-full max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="text-[14.5px] font-semibold tracking-[-0.02em] text-ink-primary transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
        >
          Abyssworks
        </Link>

        <HeaderNav items={items} />

        <div className="flex items-center gap-1.5">
          <CommandSearch />
          <ThemeToggle />
          <UserMenu email={session?.user.email ?? null} />
          <MobileNav items={items} />
        </div>
      </div>
    </header>
  );
}
