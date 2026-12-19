import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSiteSettings, updateSiteSettings } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const allowed = [
      "family_photo_url",
      "studio_instagram_url",
      "studio_github_url",
      "creator_one_instagram_url",
      "creator_one_linkedin_url",
      "creator_two_instagram_url",
      "creator_two_linkedin_url",
      "studio_name",
      "domain",
      "contact_email",
      "hero_eyebrow_id",
      "hero_eyebrow_en",
      "hero_title_id",
      "hero_title_en",
      "hero_accent_id",
      "hero_accent_en",
      "hero_desc_id",
      "hero_desc_en",
      "manifesto_quote_id",
      "manifesto_quote_en",
      "creator_one_name",
      "creator_one_bio_id",
      "creator_one_bio_en",
      "creator_two_name",
      "creator_two_bio_id",
      "creator_two_bio_en",
    ] as const;

    const patch: Record<string, string> = {};
    for (const key of allowed) {
      if (typeof body[key] === "string") {
        patch[key] = (body[key] as string).trim();
      }
    }

    const settings = await updateSiteSettings(patch);
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan pengaturan." },
      { status: 400 }
    );
  }
}
