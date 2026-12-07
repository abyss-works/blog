/** 현재 경로가 내비게이션 항목에 해당하는지 판정한다. */
export function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/" || pathname.startsWith("/posts/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
