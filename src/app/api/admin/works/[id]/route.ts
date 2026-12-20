import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteWork, updateWork } from "@/lib/repository";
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const patch: Partial<WorkInput> = {};

    if (body.slug !== undefined) {
      const s = slugify(String(body.slug));
      if (!s) return NextResponse.json({ error: "Slug tidak valid." }, { status: 400 });
      patch.slug = s;
    }
    if (body.catalog_no !== undefined) patch.catalog_no = String(body.catalog_no).trim();
    if (body.category !== undefined && CATEGORIES.includes(body.category as WorkCategory)) {
      patch.category = body.category as WorkCategory;
    }
    if (body.delivery_type !== undefined && DELIVERIES.includes(body.delivery_type as DeliveryType)) {
      patch.delivery_type = body.delivery_type as DeliveryType;
    }
    if (body.status !== undefined && STATUSES.includes(body.status as WorkStatus)) {
      patch.status = body.status as WorkStatus;
    }
    if (
      body.work_stage !== undefined &&
      (["early_progress", "finished_iterating", "on_hold", "completed"] as const).includes(
        body.work_stage as "early_progress" | "finished_iterating" | "on_hold" | "completed"
      )
    ) {
      patch.work_stage = body.work_stage as WorkInput["work_stage"];
    }
    if (
      body.proudness_level !== undefined &&
      (["very_proud", "steady", "less_proud"] as const).includes(
        body.proudness_level as "very_proud" | "steady" | "less_proud"
      )
    ) {
      patch.proudness_level = body.proudness_level as WorkInput["proudness_level"];
    }
    if (
      body.collab_status !== undefined &&
      (["open_dev", "open_event", "closed"] as const).includes(
        body.collab_status as "open_dev" | "open_event" | "closed"
      )
    ) {
      patch.collab_status = body.collab_status as WorkInput["collab_status"];
    }
    if (body.featured !== undefined) patch.featured = Boolean(body.featured);
    if (body.sort_order !== undefined) patch.sort_order = Number(body.sort_order) || 0;
    if (body.creator !== undefined) patch.creator = String(body.creator).trim();
    if (body.platform_label !== undefined) patch.platform_label = String(body.platform_label).trim();
    if (body.version !== undefined) patch.version = String(body.version).trim();
    if (body.url !== undefined) patch.url = String(body.url).trim();
    if (body.file_size !== undefined) patch.file_size = body.file_size ? String(body.file_size).trim() : null;
    if (body.cover_image_url !== undefined) {
      patch.cover_image_url = body.cover_image_url ? String(body.cover_image_url).trim() : null;
    }
    if (Array.isArray(body.gallery_images)) {
      patch.gallery_images = (body.gallery_images as GalleryImage[]).filter(
        (g) => g && typeof g.url === "string" && g.url.trim()
      );
    }
    if (body.art_preset !== undefined && PRESETS.includes(body.art_preset as ArtPreset)) {
      patch.art_preset = body.art_preset as ArtPreset;
    }
    if (body.title_id !== undefined) patch.title_id = String(body.title_id).trim();
    if (body.title_en !== undefined) patch.title_en = String(body.title_en).trim();
    if (body.subtitle_id !== undefined) patch.subtitle_id = String(body.subtitle_id).trim();
    if (body.subtitle_en !== undefined) patch.subtitle_en = String(body.subtitle_en).trim();
    if (body.tagline_id !== undefined) patch.tagline_id = String(body.tagline_id).trim();
    if (body.tagline_en !== undefined) patch.tagline_en = String(body.tagline_en).trim();
    if (body.description_id !== undefined) patch.description_id = String(body.description_id).trim();
    if (body.description_en !== undefined) patch.description_en = String(body.description_en).trim();
    if (body.highlight_note_id !== undefined) patch.highlight_note_id = String(body.highlight_note_id).trim();
    if (body.highlight_note_en !== undefined) patch.highlight_note_en = String(body.highlight_note_en).trim();
    if (body.cta_label_id !== undefined) patch.cta_label_id = String(body.cta_label_id).trim();
    if (body.cta_label_en !== undefined) patch.cta_label_en = String(body.cta_label_en).trim();
    if (body.last_updated_at !== undefined) patch.last_updated_at = String(body.last_updated_at).trim();
    if (Array.isArray(body.changelog)) {
      patch.changelog = (body.changelog as WorkInput["changelog"]).filter(
        (c) => c && (typeof c.summary_id === "string" || typeof c.summary_en === "string")
      );
    }
    if (body.tags !== undefined) {
      patch.tags = Array.isArray(body.tags)
        ? body.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(body.tags)
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
    }

    const updated = await updateWork(id, patch);
    return NextResponse.json({ work: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal update karya." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await context.params;
    await deleteWork(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus karya." },
      { status: 400 }
    );
  }
}
