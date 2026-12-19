import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSupabaseAdmin, STORAGE_BUCKET } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".pdf",
  ".apk",
  ".zip",
  ".xlsx",
  ".xls",
  ".csv",
  ".pptx",
  ".docx",
  ".txt",
]);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = formData.get("folder") === "files" ? "files" : "covers";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "File kosong." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 25 MB." }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { error: `Tipe file "${ext || "unknown"}" tidak diizinkan.` },
        { status: 400 }
      );
    }

    const baseName = path
      .basename(file.name, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .slice(0, 40);
    const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${baseName || "asset"}${ext}`;
    const objectPath = `${folder}/${uniqueName}`;

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const sb = getSupabaseAdmin();
    if (sb) {
      const { error } = await sb.storage
        .from(STORAGE_BUCKET)
        .upload(objectPath, buffer, {
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      const { data } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);
      return NextResponse.json({
        url: data.publicUrl,
        fileSize: formatFileSize(file.size),
        fileName: file.name,
        storage: "supabase",
      });
    }

    // Local preview fallback
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
      fs.mkdirSync(uploadDir, { recursive: true });
      fs.writeFileSync(path.join(uploadDir, uniqueName), buffer);
      return NextResponse.json({
        url: `/uploads/${folder}/${uniqueName}`,
        fileSize: formatFileSize(file.size),
        fileName: file.name,
        storage: "local",
      });
    } catch {
      if (file.type.startsWith("image/") && file.size <= 1_500_000) {
        return NextResponse.json({
          url: `data:${file.type};base64,${buffer.toString("base64")}`,
          fileSize: formatFileSize(file.size),
          fileName: file.name,
          storage: "inline",
        });
      }
      return NextResponse.json(
        { error: "Upload lokal gagal. Hubungkan Supabase Storage di environment variables." },
        { status: 500 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload gagal." },
      { status: 500 }
    );
  }
}
