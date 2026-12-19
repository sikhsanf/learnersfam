"use client";

import { useEffect, useState } from "react";
import type { SiteSettings } from "@/types";

export function StudioSettingsForm({ onToast }: { onToast: (msg: string) => void }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { settings?: SiteSettings }) => {
        if (data.settings) setSettings(data.settings);
      })
      .catch(() => onToast("Gagal memuat pengaturan studio"));
  }, [onToast]);

  if (!settings) {
    return (
      <div className="py-16 text-center text-xs uppercase tracking-[0.18em] text-muted">
        Loading studio settings...
      </div>
    );
  }

  const update = (key: keyof SiteSettings, val: string) => {
    setSettings((prev) => (prev ? { ...prev, [key]: val } : prev));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Failed");
      onToast("Studio settings disimpan");
    } catch {
      onToast("Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-4xl">
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl text-obsidian">
          Studio Identity &amp; Bilingual Copy
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Edit bagian &ldquo;Who We Are&rdquo; (Hero &amp; Manifesto) dalam Bahasa Indonesia (mix) dan English.
        </p>
      </div>

      <section className="bg-paper rule-all p-6 space-y-4">
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-muted">Brand &amp; Contact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <InputBlock label="Studio Name" value={settings.studio_name} onChange={(v) => update("studio_name", v)} />
          <InputBlock label="Domain" value={settings.domain} onChange={(v) => update("domain", v)} />
          <InputBlock label="Contact Email" value={settings.contact_email} onChange={(v) => update("contact_email", v)} />
        </div>
        <InputBlock
          label="Family Photo URL"
          value={settings.family_photo_url || ""}
          onChange={(v) => update("family_photo_url", v)}
        />
      </section>

      <section className="bg-paper rule-all p-6 space-y-5">
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-muted">Hero Section (Who We Are)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputBlock label="Eyebrow (ID)" value={settings.hero_eyebrow_id} onChange={(v) => update("hero_eyebrow_id", v)} />
          <InputBlock label="Eyebrow (EN)" value={settings.hero_eyebrow_en} onChange={(v) => update("hero_eyebrow_en", v)} />
          <InputBlock label="Headline Start (ID)" value={settings.hero_title_id} onChange={(v) => update("hero_title_id", v)} />
          <InputBlock label="Headline Start (EN)" value={settings.hero_title_en} onChange={(v) => update("hero_title_en", v)} />
          <InputBlock label="Italic Accent Phrase (ID)" value={settings.hero_accent_id} onChange={(v) => update("hero_accent_id", v)} />
          <InputBlock label="Italic Accent Phrase (EN)" value={settings.hero_accent_en} onChange={(v) => update("hero_accent_en", v)} />
          <TextAreaBlock label="Intro Paragraph (ID)" value={settings.hero_desc_id} onChange={(v) => update("hero_desc_id", v)} />
          <TextAreaBlock label="Intro Paragraph (EN)" value={settings.hero_desc_en} onChange={(v) => update("hero_desc_en", v)} />
        </div>
      </section>

      <section className="bg-paper rule-all p-6 space-y-5">
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-muted">Manifesto &amp; Creators</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextAreaBlock label="Manifesto Quote (ID)" value={settings.manifesto_quote_id} onChange={(v) => update("manifesto_quote_id", v)} />
          <TextAreaBlock label="Manifesto Quote (EN)" value={settings.manifesto_quote_en} onChange={(v) => update("manifesto_quote_en", v)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 rule-t">
          <InputBlock label="Creator 1 Name" value={settings.creator_one_name} onChange={(v) => update("creator_one_name", v)} />
          <InputBlock label="Creator 2 Name" value={settings.creator_two_name} onChange={(v) => update("creator_two_name", v)} />
          <TextAreaBlock label="Creator 1 Bio (ID)" value={settings.creator_one_bio_id} onChange={(v) => update("creator_one_bio_id", v)} />
          <TextAreaBlock label="Creator 2 Bio (ID)" value={settings.creator_two_bio_id} onChange={(v) => update("creator_two_bio_id", v)} />
          <TextAreaBlock label="Creator 1 Bio (EN)" value={settings.creator_one_bio_en} onChange={(v) => update("creator_one_bio_en", v)} />
          <TextAreaBlock label="Creator 2 Bio (EN)" value={settings.creator_two_bio_en} onChange={(v) => update("creator_two_bio_en", v)} />
        </div>
      </section>

      <section className="bg-paper rule-all p-6 space-y-5">
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Social Media &amp; Profiles
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputBlock
            label="Studio Instagram URL"
            value={settings.studio_instagram_url || ""}
            onChange={(v) => update("studio_instagram_url", v)}
          />
          <InputBlock
            label="Studio GitHub URL"
            value={settings.studio_github_url || ""}
            onChange={(v) => update("studio_github_url", v)}
          />
          <InputBlock
            label="Creator 1 Instagram URL"
            value={settings.creator_one_instagram_url || ""}
            onChange={(v) => update("creator_one_instagram_url", v)}
          />
          <InputBlock
            label="Creator 1 LinkedIn URL"
            value={settings.creator_one_linkedin_url || ""}
            onChange={(v) => update("creator_one_linkedin_url", v)}
          />
          <InputBlock
            label="Creator 2 Instagram URL"
            value={settings.creator_two_instagram_url || ""}
            onChange={(v) => update("creator_two_instagram_url", v)}
          />
          <InputBlock
            label="Creator 2 LinkedIn URL"
            value={settings.creator_two_linkedin_url || ""}
            onChange={(v) => update("creator_two_linkedin_url", v)}
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 bg-obsidian hover:bg-charcoal disabled:opacity-60 text-ivory text-[11px] uppercase tracking-[0.2em] font-medium cursor-pointer"
        >
          {saving ? "Saving..." : "Save Studio Settings"}
        </button>
      </div>
    </form>
  );
}

function InputBlock({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[10px] uppercase tracking-[0.15em] text-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 bg-white rule-all text-sm text-obsidian focus:outline-none focus:border-obsidian"
      />
    </label>
  );
}

function TextAreaBlock({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[10px] uppercase tracking-[0.15em] text-muted">{label}</span>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 bg-white rule-all text-sm text-obsidian focus:outline-none focus:border-obsidian"
      />
    </label>
  );
}
