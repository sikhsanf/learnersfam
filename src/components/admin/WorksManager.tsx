"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Star, Trash2, Upload, X } from "lucide-react";
import { ART_PRESET_OPTIONS, WorkVisual } from "@/components/ArtPlates";
import type {
  ArtPreset,
  ChangelogEntry,
  CollabStatus,
  DeliveryType,
  GalleryImage,
  ProudnessLevel,
  Work,
  WorkCategory,
  WorkStage,
  WorkStatus,
} from "@/types";

interface FormState {
  id?: string;
  slug: string;
  catalog_no: string;
  category: WorkCategory;
  delivery_type: DeliveryType;
  status: WorkStatus;
  work_stage: WorkStage;
  proudness_level: ProudnessLevel;
  collab_status: CollabStatus;
  featured: boolean;
  sort_order: number;
  creator: string;
  platform_label: string;
  version: string;
  url: string;
  file_size: string;
  cover_image_url: string;
  gallery_images: GalleryImage[];
  art_preset: ArtPreset;
  title_id: string;
  title_en: string;
  subtitle_id: string;
  subtitle_en: string;
  tagline_id: string;
  tagline_en: string;
  description_id: string;
  description_en: string;
  highlight_note_id: string;
  highlight_note_en: string;
  cta_label_id: string;
  cta_label_en: string;
  tags: string;
  last_updated_at: string;
  changelog: ChangelogEntry[];
}

const emptyForm = (nextOrder: number): FormState => ({
  slug: "",
  catalog_no: String(nextOrder).padStart(2, "0"),
  category: "education",
  delivery_type: "link",
  status: "published",
  work_stage: "finished_iterating",
  proudness_level: "steady",
  collab_status: "closed",
  featured: false,
  sort_order: nextOrder,
  creator: "Ikhsan & Catherine",
  platform_label: "Web App",
  version: "v1.0",
  url: "",
  file_size: "",
  cover_image_url: "",
  gallery_images: [],
  art_preset: "aurora",
  title_id: "",
  title_en: "",
  subtitle_id: "",
  subtitle_en: "",
  tagline_id: "",
  tagline_en: "",
  description_id: "",
  description_en: "",
  highlight_note_id: "",
  highlight_note_en: "",
  cta_label_id: "Buka Web App",
  cta_label_en: "Launch Web App",
  tags: "",
  last_updated_at: new Date().toISOString().slice(0, 10),
  changelog: [],
});

export function WorksManager({ onToast }: { onToast: (msg: string) => void }) {
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<"all" | WorkCategory>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | WorkStatus>("all");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [langTab, setLangTab] = useState<"id" | "en">("id");
  const [form, setForm] = useState<FormState>(emptyForm(1));
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadWorks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/works", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load works.");
      const data = (await res.json()) as { works: Work[] };
      setWorks(data.works || []);
    } catch {
      onToast("Gagal memuat daftar karya");
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadWorks();
  }, [loadWorks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return works.filter((w) => {
      const mCat = filterCat === "all" || w.category === filterCat;
      const mStatus = filterStatus === "all" || w.status === filterStatus;
      const mQ =
        !q ||
        w.title_id.toLowerCase().includes(q) ||
        w.title_en.toLowerCase().includes(q) ||
        w.slug.toLowerCase().includes(q);
      return mCat && mStatus && mQ;
    });
  }, [works, filterCat, filterStatus, search]);

  const openCreate = () => {
    setErrorMsg(null);
    setLangTab("id");
    setForm(emptyForm(works.length + 1));
    setModalOpen(true);
  };

  const openEdit = (w: Work) => {
    setErrorMsg(null);
    setLangTab("id");
    setForm({
      id: w.id,
      slug: w.slug,
      catalog_no: w.catalog_no,
      category: w.category,
      delivery_type: w.delivery_type,
      status: w.status,
      work_stage: w.work_stage || "finished_iterating",
      proudness_level: w.proudness_level || "steady",
      collab_status: w.collab_status || "closed",
      featured: w.featured,
      sort_order: w.sort_order,
      creator: w.creator,
      platform_label: w.platform_label,
      version: w.version,
      url: w.url,
      file_size: w.file_size || "",
      cover_image_url: w.cover_image_url || "",
      gallery_images: w.gallery_images || [],
      art_preset: w.art_preset,
      title_id: w.title_id,
      title_en: w.title_en,
      subtitle_id: w.subtitle_id,
      subtitle_en: w.subtitle_en,
      tagline_id: w.tagline_id,
      tagline_en: w.tagline_en,
      description_id: w.description_id,
      description_en: w.description_en,
      highlight_note_id: w.highlight_note_id || "",
      highlight_note_en: w.highlight_note_en || "",
      cta_label_id: w.cta_label_id,
      cta_label_en: w.cta_label_en,
      tags: w.tags.join(", "),
      last_updated_at: w.last_updated_at || "",
      changelog: w.changelog || [],
    });
    setModalOpen(true);
  };

  const handleUpload = async (
    file: File,
    folder: "covers" | "files",
    target: "cover" | "file" | "gallery"
  ) => {
    setUploadingField(target);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as {
        url?: string;
        fileSize?: string;
        error?: string;
      };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload gagal.");
      if (target === "cover") {
        setForm((prev) => ({ ...prev, cover_image_url: data.url! }));
      } else if (target === "file") {
        setForm((prev) => ({
          ...prev,
          url: data.url!,
          file_size: data.fileSize || prev.file_size,
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          gallery_images: [
            ...prev.gallery_images,
            {
              url: data.url!,
              label_id: `Preview ${prev.gallery_images.length + 1}`,
              label_en: `View ${prev.gallery_images.length + 1}`,
            },
          ],
        }));
      }
      onToast("Upload berhasil");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        ...form,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };
      const res = await fetch(
        form.id ? `/api/admin/works/${form.id}` : "/api/admin/works",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan karya.");
      setModalOpen(false);
      onToast(form.id ? "Karya diperbarui" : "Karya baru ditambahkan");
      await loadWorks();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error saving work.");
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (w: Work, patch: Partial<Work>) => {
    try {
      const res = await fetch(`/api/admin/works/${w.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Failed");
      setWorks((prev) => prev.map((item) => (item.id === w.id ? { ...item, ...patch } : item)));
      onToast("Updated");
    } catch {
      onToast("Gagal update status");
    }
  };

  const handleDelete = async (w: Work) => {
    if (!window.confirm(`Hapus karya "${w.title_id}"?`)) return;
    try {
      const res = await fetch(`/api/admin/works/${w.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      setWorks((prev) => prev.filter((item) => item.id !== w.id));
      onToast("Karya dihapus");
    } catch {
      onToast("Gagal menghapus karya");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-obsidian">Curated Works Catalog</h2>
          <p className="text-xs text-muted mt-0.5">
            Tambah, edit konten bilingual (ID &amp; EN), upload cover atau file PDF/APK/XLSX.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2.5 bg-obsidian hover:bg-charcoal text-ivory text-[11px] uppercase tracking-[0.16em] inline-flex items-center gap-2 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Work</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or slug..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white rule-all focus:outline-none focus:border-obsidian"
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value as typeof filterCat)}
          className="px-3 py-2 text-xs bg-white rule-all"
        >
          <option value="all">All Wings</option>
          <option value="education">Education</option>
          <option value="tools">Tools</option>
          <option value="games">Games</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
          className="px-3 py-2 text-xs bg-white rule-all"
        >
          <option value="all">All Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Works List */}
      <div className="bg-paper rule-all overflow-x-auto">
        {loading ? (
          <div className="py-16 text-center text-xs uppercase tracking-[0.18em] text-muted">
            Loading works...
          </div>
        ) : (
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead className="bg-ivory/80 text-[10px] uppercase tracking-[0.16em] text-muted rule-b">
              <tr>
                <th className="py-3 px-4">No.</th>
                <th className="py-3 px-4">Work</th>
                <th className="py-3 px-4">Wing</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Featured</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian/10">
              {filtered.map((w) => (
                <tr key={w.id} className="hover:bg-ivory/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-[11px] text-muted tabular-nums">
                    {w.catalog_no}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white p-0.5 rule-all overflow-hidden shrink-0">
                        <WorkVisual
                          coverImageUrl={w.cover_image_url}
                          artPreset={w.art_preset}
                          alt={w.title_id}
                          uid={`adm-${w.id}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-serif text-base text-obsidian leading-tight truncate">
                          {w.title_id}
                        </div>
                        <div className="text-[11px] text-muted font-mono truncate">
                          /{w.slug} · {w.creator}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 uppercase tracking-[0.12em] text-[10px] text-charcoal">
                    {w.category}
                  </td>
                  <td className="py-3 px-4 text-charcoal whitespace-nowrap">
                    {w.platform_label}
                    {w.delivery_type === "download" && w.file_size ? ` · ${w.file_size}` : ""}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() =>
                        quickToggle(w, {
                          status: w.status === "published" ? "draft" : "published",
                        })
                      }
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] cursor-pointer ${
                        w.status === "published"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : w.status === "draft"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-stone-100 text-stone-600 border border-stone-200"
                      }`}
                    >
                      {w.status}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => quickToggle(w, { featured: !w.featured })}
                      className="p-1 cursor-pointer"
                      aria-label="Toggle featured"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          w.featured ? "fill-amber-400 text-amber-500" : "text-obsidian/20"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEdit(w)}
                      className="p-1.5 text-obsidian hover:bg-obsidian/5 cursor-pointer"
                      aria-label={`Edit ${w.title_id}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(w)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer ml-1"
                      aria-label={`Delete ${w.title_id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted">
                    No works match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-obsidian/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-ivory w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-obsidian/15 flex flex-col"
          >
            <div className="sticky top-0 z-10 bg-paper px-6 py-4 rule-b flex items-center justify-between">
              <h3 className="font-serif text-2xl text-obsidian">
                {form.id ? "Edit Work" : "Add New Work"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 hover:bg-obsidian/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              {/* Bilingual Tabs */}
              <div className="space-y-4">
                <div className="flex items-center gap-1 bg-white rule-all p-1 w-fit">
                  <button
                    type="button"
                    onClick={() => setLangTab("id")}
                    className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] cursor-pointer ${
                      langTab === "id" ? "bg-obsidian text-ivory font-semibold" : "text-muted"
                    }`}
                  >
                    ID (Mix)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLangTab("en")}
                    className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] cursor-pointer ${
                      langTab === "en" ? "bg-obsidian text-ivory font-semibold" : "text-muted"
                    }`}
                  >
                    EN (Full)
                  </button>
                </div>

                {langTab === "id" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Judul (ID) *">
                      <input
                        required
                        value={form.title_id}
                        onChange={(e) => setForm({ ...form, title_id: e.target.value })}
                        className="cms-input"
                        placeholder="Contoh: Iqra Spark"
                      />
                    </Field>
                    <Field label="Subtitle (ID)">
                      <input
                        value={form.subtitle_id}
                        onChange={(e) => setForm({ ...form, subtitle_id: e.target.value })}
                        className="cms-input"
                        placeholder="Belajar hijaiyah interaktif"
                      />
                    </Field>
                    <Field label="Tagline 1 baris (ID)" className="sm:col-span-2">
                      <input
                        value={form.tagline_id}
                        onChange={(e) => setForm({ ...form, tagline_id: e.target.value })}
                        className="cms-input"
                      />
                    </Field>
                    <Field label="Deskripsi Lengkap (ID)" className="sm:col-span-2">
                      <textarea
                        rows={3}
                        value={form.description_id}
                        onChange={(e) => setForm({ ...form, description_id: e.target.value })}
                        className="cms-input"
                      />
                    </Field>
                    <Field label="Catatan Highlight / Editor's Choice (ID)" className="sm:col-span-2">
                      <textarea
                        rows={2}
                        value={form.highlight_note_id}
                        onChange={(e) => setForm({ ...form, highlight_note_id: e.target.value })}
                        className="cms-input"
                        placeholder="Penjelasan lebih detail kenapa karya ini masuk sorotan..."
                      />
                    </Field>
                    <Field label="Teks Tombol CTA (ID)">
                      <input
                        value={form.cta_label_id}
                        onChange={(e) => setForm({ ...form, cta_label_id: e.target.value })}
                        className="cms-input"
                        placeholder="Buka Web App / Download PDF"
                      />
                    </Field>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Title (EN)">
                      <input
                        value={form.title_en}
                        onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                        className="cms-input"
                      />
                    </Field>
                    <Field label="Subtitle (EN)">
                      <input
                        value={form.subtitle_en}
                        onChange={(e) => setForm({ ...form, subtitle_en: e.target.value })}
                        className="cms-input"
                      />
                    </Field>
                    <Field label="One-line Tagline (EN)" className="sm:col-span-2">
                      <input
                        value={form.tagline_en}
                        onChange={(e) => setForm({ ...form, tagline_en: e.target.value })}
                        className="cms-input"
                      />
                    </Field>
                    <Field label="Full Description (EN)" className="sm:col-span-2">
                      <textarea
                        rows={3}
                        value={form.description_en}
                        onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                        className="cms-input"
                      />
                    </Field>
                    <Field label="Editor's Choice / Highlight Note (EN)" className="sm:col-span-2">
                      <textarea
                        rows={2}
                        value={form.highlight_note_en}
                        onChange={(e) => setForm({ ...form, highlight_note_en: e.target.value })}
                        className="cms-input"
                        placeholder="Detailed curator note for the Highlight section..."
                      />
                    </Field>
                    <Field label="CTA Button Label (EN)">
                      <input
                        value={form.cta_label_en}
                        onChange={(e) => setForm({ ...form, cta_label_en: e.target.value })}
                        className="cms-input"
                        placeholder="Launch Web App / Download Edition"
                      />
                    </Field>
                  </div>
                )}
              </div>

              {/* Metadata */}
              <div className="rule-t pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Slug (URL)">
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="cms-input font-mono text-xs"
                    placeholder="auto-from-title"
                  />
                </Field>
                <Field label="Catalog No.">
                  <input
                    value={form.catalog_no}
                    onChange={(e) => setForm({ ...form, catalog_no: e.target.value })}
                    className="cms-input font-mono text-xs"
                  />
                </Field>
                <Field label="Sort Order">
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                    className="cms-input font-mono text-xs"
                  />
                </Field>
                <Field label="Wing / Category">
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as WorkCategory })}
                    className="cms-input"
                  >
                    <option value="education">Education</option>
                    <option value="tools">Tools</option>
                    <option value="games">Games</option>
                  </select>
                </Field>
                <Field label="Delivery Type">
                  <select
                    value={form.delivery_type}
                    onChange={(e) =>
                      setForm({ ...form, delivery_type: e.target.value as DeliveryType })
                    }
                    className="cms-input"
                  >
                    <option value="link">Web Link</option>
                    <option value="download">Downloadable File</option>
                  </select>
                </Field>
                <Field label="Status">
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as WorkStatus })}
                    className="cms-input"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </Field>
                <Field label="Creator">
                  <input
                    value={form.creator}
                    onChange={(e) => setForm({ ...form, creator: e.target.value })}
                    className="cms-input"
                  />
                </Field>
                <Field label="Platform Label">
                  <input
                    value={form.platform_label}
                    onChange={(e) => setForm({ ...form, platform_label: e.target.value })}
                    className="cms-input"
                    placeholder="Web App / PDF Pack / APK"
                  />
                </Field>
                <Field label="Version">
                  <input
                    value={form.version}
                    onChange={(e) => setForm({ ...form, version: e.target.value })}
                    className="cms-input font-mono text-xs"
                  />
                </Field>
              </div>

              {/* URL / File Upload */}
              <div className="rule-t pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field
                  label={form.delivery_type === "download" ? "File Download URL" : "Web App URL"}
                  className="sm:col-span-2"
                >
                  <div className="flex gap-2">
                    <input
                      value={form.url}
                      onChange={(e) => setForm({ ...form, url: e.target.value })}
                      className="cms-input font-mono text-xs flex-1"
                      placeholder="https://..."
                    />
                    {form.delivery_type === "download" && (
                      <label className="px-3 py-2 bg-white rule-all hover:border-obsidian/40 text-xs flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === "file" ? "..." : "Upload"}</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload(f, "files", "file");
                          }}
                        />
                      </label>
                    )}
                  </div>
                </Field>
                <Field label="File Size (opsional)">
                  <input
                    value={form.file_size}
                    onChange={(e) => setForm({ ...form, file_size: e.target.value })}
                    className="cms-input font-mono text-xs"
                    placeholder="8.2 MB"
                  />
                </Field>
              </div>

              {/* Work Status, Proudness & Collaboration */}
              <div className="rule-t pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Work Status">
                  <select
                    value={form.work_stage}
                    onChange={(e) => setForm({ ...form, work_stage: e.target.value as WorkStage })}
                    className="cms-input"
                  >
                    <option value="early_progress">In Early Progress</option>
                    <option value="finished_iterating">Finished &amp; Iterating</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </Field>
                <Field label="Proudness Level">
                  <select
                    value={form.proudness_level}
                    onChange={(e) =>
                      setForm({ ...form, proudness_level: e.target.value as ProudnessLevel })
                    }
                    className="cms-input"
                  >
                    <option value="very_proud">Very Proud (Sangat Bangga)</option>
                    <option value="steady">Satisfied (Biasa Saja)</option>
                    <option value="less_proud">Needs Polish (Kurang Puas)</option>
                  </select>
                </Field>
                <Field label="Open for Collaboration">
                  <select
                    value={form.collab_status}
                    onChange={(e) =>
                      setForm({ ...form, collab_status: e.target.value as CollabStatus })
                    }
                    className="cms-input"
                  >
                    <option value="open_dev">Open for Development</option>
                    <option value="open_event">Open for Events &amp; Activity</option>
                    <option value="closed">Closed</option>
                  </select>
                </Field>
              </div>

              {/* Cover Visual & Art Plate Preset */}
              <div className="rule-t pt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <Field label="Cover Image URL (kosongkan untuk pakai Art Plate)">
                    <div className="flex gap-2">
                      <input
                        value={form.cover_image_url}
                        onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                        className="cms-input font-mono text-xs flex-1"
                        placeholder="https://... atau upload"
                      />
                      <label className="px-3 py-2 bg-white rule-all hover:border-obsidian/40 text-xs flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === "cover" ? "..." : "Upload"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload(f, "covers", "cover");
                          }}
                        />
                      </label>
                    </div>
                  </Field>
                  <Field label="Art Plate Preset">
                    <select
                      value={form.art_preset}
                      onChange={(e) => setForm({ ...form, art_preset: e.target.value as ArtPreset })}
                      className="cms-input"
                    >
                      {ART_PRESET_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                {/* Gallery Screenshots Upload */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                      Gallery Screenshots ({form.gallery_images.length})
                    </span>
                    <label className="text-[11px] uppercase tracking-[0.14em] text-obsidian underline underline-offset-4 cursor-pointer">
                      {uploadingField === "gallery" ? "Uploading..." : "+ Add Screenshot"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUpload(f, "covers", "gallery");
                        }}
                      />
                    </label>
                  </div>
                  {form.gallery_images.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {form.gallery_images.map((g, i) => (
                        <div key={i} className="relative w-20 h-16 bg-white p-1 rule-all">
                          <img src={g.url} alt={g.label_id} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                gallery_images: prev.gallery_images.filter((_, idx) => idx !== i),
                              }))
                            }
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-obsidian text-ivory rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Tags (pisahkan dengan koma)">
                    <input
                      value={form.tags}
                      onChange={(e) => setForm({ ...form, tags: e.target.value })}
                      className="cms-input"
                      placeholder="Education, Kids, Audio, PWA"
                    />
                  </Field>
                  <Field label="Last Updated (YYYY-MM-DD)">
                    <input
                      type="date"
                      value={form.last_updated_at}
                      onChange={(e) => setForm({ ...form, last_updated_at: e.target.value })}
                      className="cms-input font-mono text-xs"
                    />
                  </Field>
                </div>

                {/* Changelog Entries Editor */}
                <div className="space-y-3 bg-paper p-4 rule-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                      Changelog ({form.changelog.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          changelog: [
                            {
                              version: prev.version || "v1.0",
                              date: prev.last_updated_at || new Date().toISOString().slice(0, 10),
                              summary_id: "",
                              summary_en: "",
                            },
                            ...prev.changelog,
                          ],
                        }))
                      }
                      className="text-[11px] uppercase tracking-[0.14em] text-obsidian underline underline-offset-4 cursor-pointer"
                    >
                      + Add Changelog Entry
                    </button>
                  </div>
                  {form.changelog.length > 0 && (
                    <div className="space-y-3">
                      {form.changelog.map((entry, idx) => (
                        <div key={idx} className="bg-white p-3 rule-all space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              value={entry.version}
                              onChange={(e) => {
                                const next = [...form.changelog];
                                next[idx] = { ...next[idx], version: e.target.value };
                                setForm({ ...form, changelog: next });
                              }}
                              className="cms-input font-mono text-xs w-28"
                              placeholder="v1.0"
                            />
                            <input
                              type="date"
                              value={entry.date}
                              onChange={(e) => {
                                const next = [...form.changelog];
                                next[idx] = { ...next[idx], date: e.target.value };
                                setForm({ ...form, changelog: next });
                              }}
                              className="cms-input font-mono text-xs w-40"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  changelog: prev.changelog.filter((_, i) => i !== idx),
                                }))
                              }
                              className="ml-auto text-[11px] uppercase tracking-[0.12em] text-crimson hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          <input
                            value={entry.summary_id}
                            onChange={(e) => {
                              const next = [...form.changelog];
                              next[idx] = { ...next[idx], summary_id: e.target.value };
                              setForm({ ...form, changelog: next });
                            }}
                            className="cms-input text-xs"
                            placeholder="Ringkasan perubahan (ID)..."
                          />
                          <input
                            value={entry.summary_en}
                            onChange={(e) => {
                              const next = [...form.changelog];
                              next[idx] = { ...next[idx], summary_en: e.target.value };
                              setForm({ ...form, changelog: next });
                            }}
                            className="cms-input text-xs"
                            placeholder="Change summary (EN)..."
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-obsidian cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-obsidian"
                  />
                  <span>Tampilkan di Highlight (Editor&apos;s Choice)</span>
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 bg-paper px-6 py-4 rule-t flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-obsidian cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-obsidian hover:bg-charcoal disabled:opacity-60 text-ivory text-[11px] uppercase tracking-[0.18em] font-medium cursor-pointer"
              >
                {saving ? "Saving..." : form.id ? "Save Changes" : "Create Work"}
              </button>
            </div>
          </form>
        </div>
      )}

      <style jsx global>{`
        .cms-input {
          width: 100%;
          padding: 0.55rem 0.75rem;
          background: #ffffff;
          border: 1px solid rgba(20, 19, 17, 0.14);
          font-size: 0.875rem;
          color: #141311;
          outline: none;
        }
        .cms-input:focus {
          border-color: #141311;
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="block text-[10px] uppercase tracking-[0.15em] text-muted">{label}</span>
      {children}
    </label>
  );
}
