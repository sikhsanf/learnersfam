import { NextRequest, NextResponse } from "next/server";
import { trackAnalyticsEvent } from "@/lib/repository";
import { cleanReferrerHost, parseUserAgent } from "@/lib/ua-parser";
import type { Language } from "@/types";

export const dynamic = "force-dynamic";

function safeDecode(val: string | null): string {
  if (!val) return "Unknown";
  try {
    return decodeURIComponent(val);
  } catch {
    return val;
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawText = await req.text();
    if (!rawText) return NextResponse.json({ ok: false }, { status: 400 });
    const body = JSON.parse(rawText) as Record<string, unknown>;

    const path = typeof body.path === "string" ? body.path.slice(0, 300) : "/";
    if (path.startsWith("/admin")) {
      return NextResponse.json({ ok: true, skipped: "admin_path" });
    }

    const ua = req.headers.get("user-agent") || "";
    const parsedUA = parseUserAgent(ua);
    if (parsedUA.isBot) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const session_token =
      typeof body.session_token === "string" ? body.session_token.slice(0, 80) : "";
    const visitor_id = typeof body.visitor_id === "string" ? body.visitor_id.slice(0, 80) : "";
    const event_type =
      typeof body.event_type === "string" ? body.event_type.slice(0, 40) : "page_view";

    if (!session_token || !visitor_id) {
      return NextResponse.json({ ok: false, error: "missing_ids" }, { status: 400 });
    }

    const host = req.headers.get("host") || undefined;
    const rawReferrer = typeof body.referrer === "string" ? body.referrer : "";
    const referrer = cleanReferrerHost(rawReferrer, host);

    const country = safeDecode(req.headers.get("x-vercel-ip-country"));
    const city = safeDecode(req.headers.get("x-vercel-ip-city"));
    const language: Language = body.language === "en" ? "en" : "id";

    await trackAnalyticsEvent({
      session_token,
      visitor_id,
      event_type,
      work_id: typeof body.work_id === "string" ? body.work_id : null,
      work_slug: typeof body.work_slug === "string" ? body.work_slug.slice(0, 120) : null,
      work_title: typeof body.work_title === "string" ? body.work_title.slice(0, 160) : null,
      path,
      referrer,
      utm_source: typeof body.utm_source === "string" ? body.utm_source.slice(0, 80) : null,
      utm_medium: typeof body.utm_medium === "string" ? body.utm_medium.slice(0, 80) : null,
      utm_campaign: typeof body.utm_campaign === "string" ? body.utm_campaign.slice(0, 80) : null,
      device_type: parsedUA.device_type,
      browser: parsedUA.browser,
      os: parsedUA.os,
      country: country || "Unknown",
      city: city || "Unknown",
      language,
      screen_size: typeof body.screen_size === "string" ? body.screen_size.slice(0, 30) : "",
      is_returning: Boolean(body.is_returning),
      duration_seconds: Number(body.duration_seconds || 0),
      metadata:
        body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
          ? (body.metadata as Record<string, unknown>)
          : {},
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/analytics/track]", err);
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
