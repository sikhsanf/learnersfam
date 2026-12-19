import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAnalyticsSummary } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rawRange = req.nextUrl.searchParams.get("range") || "7d";
  const range: "24h" | "7d" | "30d" | "all" =
    rawRange === "24h" || rawRange === "7d" || rawRange === "30d" || rawRange === "all"
      ? rawRange
      : "7d";

  try {
    const summary = await getAnalyticsSummary(range);
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat analytics." },
      { status: 500 }
    );
  }
}
