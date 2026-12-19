import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSessionTimeline } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { token } = await context.params;
    const data = await getSessionTimeline(token);
    if (!data.session) {
      return NextResponse.json({ error: "Session tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat timeline session." },
      { status: 500 }
    );
  }
}
