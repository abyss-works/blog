import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkHealth } from "@/lib/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await checkHealth(() => prisma.$queryRaw`SELECT 1`);
  return NextResponse.json(status, {
    status: status.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
