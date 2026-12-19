import { NextResponse } from "next/server";
import { getDataSource, getPublishedWorks, getSiteSettings } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [works, settings] = await Promise.all([getPublishedWorks(), getSiteSettings()]);
    return NextResponse.json({
      works,
      settings,
      dataSource: getDataSource(),
    });
  } catch (err) {
    console.error("[GET /api/works]", err);
    return NextResponse.json({ error: "Failed to load catalog." }, { status: 500 });
  }
}
