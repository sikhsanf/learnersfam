import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createWork, getAllWorks, getDataSource } from "@/lib/repository";
import type { ArtPreset, DeliveryType, GalleryImage, WorkCategory, WorkInput, WorkStatus } from "@/types";

export const dynamic = "force-dynamic";

const CATEGORIES: WorkCategory[] = ["education", "tools", "games"];
const DELIVERIES: DeliveryType[] = ["link", "download"];
const STATUSES: WorkStatus[] = ["published", "draft", "archived"];
const PRESETS: ArtPreset[] = [
  "iqra",
  "math",
  "flashcards",
  "tajwid",
  "notakilat",
  "meal",
  "qr",
  "tebak",
  "hopper",
  "memory",
  "aurora",
  "prism",
];

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const works = await getAllWorks();
    return NextResponse.json({ works, dataSource: getDataSource() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load works." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const title_id = String(body.title_id || "").trim();
    if (!title_id) {
      return NextResponse.json({ error: "Judul (ID) wajib diisi." }, { status: 400 });
    }

    const rawSlug = String(body.slug || "").trim() || title_id;
    const slug = slugify(rawSlug);
    if (!slug) {
      return NextResponse.json({ error: "Slug tidak valid." }, { status: 400 });
    }

    const category = CATEGORIES.includes(body.category as WorkCategory)
      ? (body.category as WorkCategory)
      : "education";
    const delivery_type = DELIVERIES.includes(body.delivery_type as DeliveryType)
      ? (body.delivery_type as DeliveryType)
      : "link";
    const status = STATUSES.includes(body.status as WorkStatus)
      ? (body.status as WorkStatus)
      : "published";
    const art_preset = PRESETS.includes(body.art_preset as ArtPreset)
      ? (body.art_preset as ArtPreset)
      : "aurora";

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof body.tags === "string"
        ? body.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const gallery_images: GalleryImage[] = Array.isArray(body.gallery_images)
      ? (body.gallery_images as GalleryImage[]).filter((g) => g && typeof g.url === "string" && g.url.trim())
      : [];

    const work_stage = (["early_progress", "finished_iterating", "on_hold", "completed"] as const).includes(
      body.work_stage as "early_progress" | "finished_iterating" | "on_hold" | "completed"
    )
      ? (body.work_stage as WorkInput["work_stage"])
      : "finished_iterating";
    const proudness_level = (["very_proud", "steady", "less_proud"] as const).includes(
      body.proudness_level as "very_proud" | "steady" | "less_proud"
    )
      ? (body.proudness_level as WorkInput["proudness_level"])
      : "steady";
    const collab_status = (["open_dev", "open_event", "closed"] as const).includes(
      body.collab_status as "open_dev" | "open_event" | "closed"
    )
      ? (body.collab_status as WorkInput["collab_status"])
      : "closed";

    const changelog = Array.isArray(body.changelog)
      ? (body.changelog as WorkInput["changelog"]).filter(
          (c) => c && (typeof c.summary_id === "string" || typeof c.summary_en === "string")
        )
      : [];

    const input: WorkInput = {
      slug,
      catalog_no: String(body.catalog_no || "01").trim() || "01",
      category,
      delivery_type,
      status,
      work_stage,
      proudness_level,
      collab_status,
      featured: Boolean(body.featured),
      sort_order: Number(body.sort_order ?? 0) || 0,
      creator: String(body.creator || "Ikhsan & Catherine").trim() || "Ikhsan & Catherine",
      platform_label: String(body.platform_label || "Web App").trim() || "Web App",
      version: String(body.version || "v1.0").trim() || "v1.0",
      url: String(body.url || "").trim(),
      file_size: body.file_size ? String(body.file_size).trim() : null,
      cover_image_url: body.cover_image_url ? String(body.cover_image_url).trim() : null,
      gallery_images,
      art_preset,
      title_id,
      title_en: String(body.title_en || "").trim(),
      subtitle_id: String(body.subtitle_id || "").trim(),
      subtitle_en: String(body.subtitle_en || "").trim(),
      tagline_id: String(body.tagline_id || "").trim(),
      tagline_en: String(body.tagline_en || "").trim(),
      description_id: String(body.description_id || "").trim(),
      description_en: String(body.description_en || "").trim(),
      highlight_note_id: String(body.highlight_note_id || "").trim(),
      highlight_note_en: String(body.highlight_note_en || "").trim(),
      cta_label_id: String(body.cta_label_id || "").trim(),
      cta_label_en: String(body.cta_label_en || "").trim(),
      tags,
      last_updated_at: String(body.last_updated_at || new Date().toISOString().slice(0, 10)).trim(),
      changelog,
    };

    const created = await createWork(input);
    return NextResponse.json({ work: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan karya." },
      { status: 400 }
    );
  }
}
