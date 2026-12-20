import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_SITE_SETTINGS,
  SEED_EVENTS,
  SEED_SESSIONS,
  SEED_WORKS,
} from "@/lib/seed-data";
import type {
  AnalyticsEvent,
  AnalyticsSummary,
  BreakdownItem,
  DailySeriesPoint,
  Language,
  SiteSettings,
  TopWorkStat,
  VisitorSession,
  Work,
  WorkInput,
} from "@/types";

interface LocalDB {
  works: Work[];
  settings: SiteSettings;
  sessions: VisitorSession[];
  events: AnalyticsEvent[];
}

const LOCAL_DB_PATH = path.join("/tmp", "learnersfam-local-db.json");

// Survive Next.js dev hot reloads within the same worker
const globalForDb = globalThis as unknown as { __lfLocalDb?: LocalDB };

function createInitialDb(): LocalDB {
  return {
    works: structuredClone(SEED_WORKS),
    settings: structuredClone(DEFAULT_SITE_SETTINGS),
    sessions: structuredClone(SEED_SESSIONS),
    events: structuredClone(SEED_EVENTS),
  };
}

function readLocalDb(): LocalDB {
  if (globalForDb.__lfLocalDb) return globalForDb.__lfLocalDb;
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as LocalDB;
      if (parsed && Array.isArray(parsed.works) && parsed.settings) {
        globalForDb.__lfLocalDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Gracefully fall back to in-memory seed
  }
  const initial = createInitialDb();
  globalForDb.__lfLocalDb = initial;
  writeLocalDb(initial);
  return initial;
}

function writeLocalDb(db: LocalDB): void {
  globalForDb.__lfLocalDb = db;
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db), "utf8");
  } catch {
    // Read-only FS fallback stays in memory safely
  }
}

export function getDataSource(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

function normalizeWorkRow(row: Record<string, unknown>): Work {
  return {
    id: String(row.id),
    slug: String(row.slug),
    catalog_no: String(row.catalog_no ?? "01"),
    category: row.category as Work["category"],
    delivery_type: row.delivery_type as Work["delivery_type"],
    status: (row.status as Work["status"]) || "published",
    work_stage: (row.work_stage as Work["work_stage"]) || "finished_iterating",
    proudness_level: (row.proudness_level as Work["proudness_level"]) || "steady",
    collab_status: (row.collab_status as Work["collab_status"]) || "closed",
    featured: Boolean(row.featured),
    sort_order: Number(row.sort_order ?? 0),
    creator: String(row.creator ?? "Ikhsan & Catherine"),
    platform_label: String(row.platform_label ?? "Web App"),
    version: String(row.version ?? "v1.0"),
    url: String(row.url ?? ""),
    file_size: row.file_size ? String(row.file_size) : null,
    cover_image_url: row.cover_image_url ? String(row.cover_image_url) : null,
    gallery_images: Array.isArray(row.gallery_images)
      ? (row.gallery_images as Work["gallery_images"])
      : [],
    art_preset: (row.art_preset as Work["art_preset"]) || "aurora",
    title_id: String(row.title_id ?? ""),
    title_en: String(row.title_en ?? ""),
    subtitle_id: String(row.subtitle_id ?? ""),
    subtitle_en: String(row.subtitle_en ?? ""),
    tagline_id: String(row.tagline_id ?? ""),
    tagline_en: String(row.tagline_en ?? ""),
    description_id: String(row.description_id ?? ""),
    description_en: String(row.description_en ?? ""),
    highlight_note_id: String(row.highlight_note_id ?? ""),
    highlight_note_en: String(row.highlight_note_en ?? ""),
    cta_label_id: String(row.cta_label_id ?? ""),
    cta_label_en: String(row.cta_label_en ?? ""),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    last_updated_at: String(row.last_updated_at ?? ""),
    changelog: Array.isArray(row.changelog) ? (row.changelog as Work["changelog"]) : [],
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

// -----------------------------------------------------------------------------
// Works CRUD
// -----------------------------------------------------------------------------
export async function getPublishedWorks(): Promise<Work[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("works")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[getPublishedWorks] Supabase error:", error.message);
      return SEED_WORKS.filter((w) => w.status === "published");
    }
    return (data || []).map((row) => normalizeWorkRow(row as Record<string, unknown>));
  }

  return readLocalDb()
    .works.filter((w) => w.status === "published")
    .sort((a, b) => a.sort_order - b.sort_order || b.created_at.localeCompare(a.created_at));
}

export async function getAllWorks(): Promise<Work[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("works")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => normalizeWorkRow(row as Record<string, unknown>));
  }

  return [...readLocalDb().works].sort(
    (a, b) => a.sort_order - b.sort_order || b.created_at.localeCompare(a.created_at)
  );
}

export async function createWork(input: WorkInput): Promise<Work> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from("works").insert(input).select("*").single();
    if (error) throw new Error(error.message);
    return normalizeWorkRow(data as Record<string, unknown>);
  }

  const db = readLocalDb();
  if (db.works.some((w) => w.slug === input.slug)) {
    throw new Error(`Slug "${input.slug}" sudah digunakan.`);
  }
  const now = new Date().toISOString();
  const created: Work = {
    ...input,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  db.works.push(created);
  writeLocalDb(db);
  return created;
}

export async function updateWork(id: string, patch: Partial<WorkInput>): Promise<Work> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("works")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return normalizeWorkRow(data as Record<string, unknown>);
  }

  const db = readLocalDb();
  const idx = db.works.findIndex((w) => w.id === id);
  if (idx === -1) throw new Error("Karya tidak ditemukan.");
  if (patch.slug && db.works.some((w, i) => w.slug === patch.slug && i !== idx)) {
    throw new Error(`Slug "${patch.slug}" sudah digunakan.`);
  }
  const updated: Work = {
    ...db.works[idx],
    ...patch,
    updated_at: new Date().toISOString(),
  };
  db.works[idx] = updated;
  writeLocalDb(db);
  return updated;
}

export async function deleteWork(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from("works").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = readLocalDb();
  db.works = db.works.filter((w) => w.id !== id);
  writeLocalDb(db);
}

// -----------------------------------------------------------------------------
// Site Settings
// -----------------------------------------------------------------------------
export async function getSiteSettings(): Promise<SiteSettings> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("site_settings")
      .select("*")
      .eq("id", "main")
      .maybeSingle();
    if (error || !data) {
      return DEFAULT_SITE_SETTINGS;
    }
    return { ...DEFAULT_SITE_SETTINGS, ...(data as Partial<SiteSettings>) };
  }

  return readLocalDb().settings;
}

export async function updateSiteSettings(
  patch: Partial<Omit<SiteSettings, "id" | "updated_at">>
): Promise<SiteSettings> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("site_settings")
      .upsert({ id: "main", ...patch }, { onConflict: "id" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return { ...DEFAULT_SITE_SETTINGS, ...(data as Partial<SiteSettings>) };
  }

  const db = readLocalDb();
  db.settings = {
    ...db.settings,
    ...patch,
    id: "main",
    updated_at: new Date().toISOString(),
  };
  writeLocalDb(db);
  return db.settings;
}

// -----------------------------------------------------------------------------
// Analytics Tracking & Queries
// -----------------------------------------------------------------------------
export interface TrackPayload {
  session_token: string;
  visitor_id: string;
  event_type: string;
  work_id?: string | null;
  work_slug?: string | null;
  work_title?: string | null;
  path: string;
  referrer: string;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  device_type: "desktop" | "mobile" | "tablet";
  browser: string;
  os: string;
  country: string;
  city: string;
  language: Language;
  screen_size: string;
  is_returning: boolean;
  duration_seconds: number;
  metadata?: Record<string, unknown>;
}

export async function trackAnalyticsEvent(payload: TrackPayload): Promise<void> {
  const nowIso = new Date().toISOString();
  const safeDuration = Math.max(0, Math.min(86_400, Math.round(payload.duration_seconds || 0)));
  const isUuid = (val?: string | null) =>
    Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: existing } = await sb
      .from("visitor_sessions")
      .select("id, page_views, duration_seconds")
      .eq("session_token", payload.session_token)
      .maybeSingle();

    if (existing) {
      const nextViews =
        payload.event_type === "page_view"
          ? Number(existing.page_views ?? 1) + 1
          : Number(existing.page_views ?? 1);
      const nextDuration = Math.max(Number(existing.duration_seconds ?? 0), safeDuration);

      await sb
        .from("visitor_sessions")
        .update({
          last_seen_at: nowIso,
          duration_seconds: nextDuration,
          page_views: nextViews,
          last_path: payload.path,
          language: payload.language,
        })
        .eq("session_token", payload.session_token);
    } else {
      await sb.from("visitor_sessions").insert({
        session_token: payload.session_token,
        visitor_id: payload.visitor_id,
        started_at: nowIso,
        last_seen_at: nowIso,
        duration_seconds: safeDuration,
        page_views: 1,
        entry_path: payload.path,
        last_path: payload.path,
        referrer: payload.referrer,
        utm_source: payload.utm_source || null,
        utm_medium: payload.utm_medium || null,
        utm_campaign: payload.utm_campaign || null,
        device_type: payload.device_type,
        browser: payload.browser,
        os: payload.os,
        country: payload.country,
        city: payload.city,
        language: payload.language,
        screen_size: payload.screen_size,
        is_returning: payload.is_returning,
      });
    }

    if (payload.event_type !== "heartbeat") {
      await sb.from("analytics_events").insert({
        session_token: payload.session_token,
        visitor_id: payload.visitor_id,
        event_type: payload.event_type,
        work_id: isUuid(payload.work_id) ? payload.work_id : null,
        work_slug: payload.work_slug || null,
        work_title: payload.work_title || null,
        path: payload.path,
        metadata: payload.metadata || {},
      });
    }
    return;
  }

  // Local preview DB
  const db = readLocalDb();
  const existing = db.sessions.find((s) => s.session_token === payload.session_token);
  if (existing) {
    existing.last_seen_at = nowIso;
    existing.duration_seconds = Math.max(existing.duration_seconds, safeDuration);
    if (payload.event_type === "page_view") existing.page_views += 1;
    existing.last_path = payload.path;
    existing.language = payload.language;
  } else {
    db.sessions.unshift({
      id: crypto.randomUUID(),
      session_token: payload.session_token,
      visitor_id: payload.visitor_id,
      started_at: nowIso,
      last_seen_at: nowIso,
      duration_seconds: safeDuration,
      page_views: 1,
      entry_path: payload.path,
      last_path: payload.path,
      referrer: payload.referrer,
      utm_source: payload.utm_source || null,
      utm_medium: payload.utm_medium || null,
      utm_campaign: payload.utm_campaign || null,
      device_type: payload.device_type,
      browser: payload.browser,
      os: payload.os,
      country: payload.country,
      city: payload.city,
      language: payload.language,
      screen_size: payload.screen_size,
      is_returning: payload.is_returning,
    });
    // Cap local store size
    if (db.sessions.length > 500) db.sessions = db.sessions.slice(0, 500);
  }

  if (payload.event_type !== "heartbeat") {
    db.events.unshift({
      id: crypto.randomUUID(),
      session_token: payload.session_token,
      visitor_id: payload.visitor_id,
      event_type: payload.event_type,
      work_id: payload.work_id || null,
      work_slug: payload.work_slug || null,
      work_title: payload.work_title || null,
      path: payload.path,
      metadata: payload.metadata || {},
      created_at: nowIso,
    });
    if (db.events.length > 2000) db.events = db.events.slice(0, 2000);
  }

  writeLocalDb(db);
}

function buildBreakdown(values: string[], limit = 6): BreakdownItem[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const raw of values) {
    const label = raw && raw.trim() ? raw.trim() : "Unknown";
    counts.set(label, (counts.get(label) || 0) + 1);
    total += 1;
  }
  if (total === 0) return [];
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }));
}

export async function getAnalyticsSummary(
  range: "24h" | "7d" | "30d" | "all"
): Promise<AnalyticsSummary> {
  const now = Date.now();
  const cutoffMs =
    range === "24h"
      ? now - 86_400_000
      : range === "7d"
        ? now - 7 * 86_400_000
        : range === "30d"
          ? now - 30 * 86_400_000
          : 0;
  const cutoffIso = cutoffMs > 0 ? new Date(cutoffMs).toISOString() : null;
  const liveCutoff = now - 5 * 60_000;

  let sessions: VisitorSession[] = [];
  let events: AnalyticsEvent[] = [];
  let works: Work[] = [];

  const sb = getSupabaseAdmin();
  if (sb) {
    let sessQuery = sb
      .from("visitor_sessions")
      .select("*")
      .order("last_seen_at", { ascending: false })
      .limit(1000);
    if (cutoffIso) sessQuery = sessQuery.gte("started_at", cutoffIso);

    let evQuery = sb
      .from("analytics_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(3000);
    if (cutoffIso) evQuery = evQuery.gte("created_at", cutoffIso);

    const [sessRes, evRes, worksRes] = await Promise.all([
      sessQuery,
      evQuery,
      sb.from("works").select("slug, title_id, category"),
    ]);
    sessions = (sessRes.data || []) as VisitorSession[];
    events = (evRes.data || []) as AnalyticsEvent[];
    works = (worksRes.data || []) as Work[];
  } else {
    const db = readLocalDb();
    sessions = db.sessions
      .filter((s) => !cutoffMs || new Date(s.started_at).getTime() >= cutoffMs)
      .sort((a, b) => b.last_seen_at.localeCompare(a.last_seen_at));
    events = db.events
      .filter((e) => !cutoffMs || new Date(e.created_at).getTime() >= cutoffMs)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    works = db.works;
  }

  const liveNow = sessions.filter(
    (s) => new Date(s.last_seen_at).getTime() >= liveCutoff
  ).length;
  const totalSessions = sessions.length;
  const returningSessions = sessions.filter((s) => s.is_returning).length;
  const newSessions = Math.max(0, totalSessions - returningSessions);
  const returningPct = totalSessions > 0 ? Math.round((returningSessions / totalSessions) * 100) : 0;
  const uniqueVisitors = new Set(sessions.map((s) => s.visitor_id)).size;
  const avgDurationSeconds =
    totalSessions > 0
      ? Math.round(sessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / totalSessions)
      : 0;
  const totalPageViews = sessions.reduce((sum, s) => sum + (s.page_views || 0), 0);
  const totalWorkOpens = events.filter((e) => e.event_type === "work_open").length;
  const totalDownloads = events.filter((e) => e.event_type === "work_download").length;

  // Daily series buckets
  const bucketDays = range === "24h" ? 1 : range === "7d" ? 7 : range === "30d" ? 14 : 14;
  const buckets = new Map<string, DailySeriesPoint>();
  for (let i = bucketDays - 1; i >= 0; i--) {
    const d = new Date(now - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    buckets.set(key, { date: key, label, sessions: 0, interactions: 0 });
  }
  for (const s of sessions) {
    const key = s.started_at.slice(0, 10);
    const pt = buckets.get(key);
    if (pt) pt.sessions += 1;
  }
  for (const e of events) {
    const key = e.created_at.slice(0, 10);
    const pt = buckets.get(key);
    if (pt && ["work_view", "work_open", "work_download", "work_share"].includes(e.event_type)) {
      pt.interactions += 1;
    }
  }

  // Top works aggregation
  const workMeta = new Map(works.map((w) => [w.slug, { title: w.title_id, category: w.category }]));
  const workMap = new Map<string, TopWorkStat>();
  for (const e of events) {
    if (!e.work_slug) continue;
    const existing = workMap.get(e.work_slug) || {
      slug: e.work_slug,
      title: e.work_title || workMeta.get(e.work_slug)?.title || e.work_slug,
      category: workMeta.get(e.work_slug)?.category || "other",
      views: 0,
      opens: 0,
      downloads: 0,
      shares: 0,
      conversionPct: 0,
    };
    if (e.event_type === "work_view") existing.views += 1;
    else if (e.event_type === "work_open") existing.opens += 1;
    else if (e.event_type === "work_download") existing.downloads += 1;
    else if (e.event_type === "work_share") existing.shares += 1;
    workMap.set(e.work_slug, existing);
  }
  const topWorks = [...workMap.values()]
    .map((w) => ({
      ...w,
      conversionPct: w.views > 0 ? Math.round(((w.opens + w.downloads) / w.views) * 100) : 0,
    }))
    .sort((a, b) => b.views + b.opens * 2 + b.downloads * 2 - (a.views + a.opens * 2 + a.downloads * 2))
    .slice(0, 10);

  const searchTerms = events
    .filter((e) => e.event_type === "search" && typeof e.metadata?.query === "string")
    .map((e) => String(e.metadata.query).toLowerCase());

  const countryLabels = sessions.map((s) =>
    s.city && s.city !== "Unknown" ? `${s.city}, ${s.country}` : s.country
  );

  return {
    range,
    dataSource: getDataSource(),
    kpis: {
      liveNow,
      totalSessions,
      newSessions,
      returningSessions,
      returningPct,
      uniqueVisitors,
      avgDurationSeconds,
      totalPageViews,
      totalWorkOpens,
      totalDownloads,
    },
    dailySeries: [...buckets.values()],
    topWorks,
    breakdowns: {
      devices: buildBreakdown(sessions.map((s) => s.device_type)),
      browsers: buildBreakdown(sessions.map((s) => s.browser)),
      languages: buildBreakdown(sessions.map((s) => s.language.toUpperCase())),
      referrers: buildBreakdown(sessions.map((s) => s.referrer)),
      countries: buildBreakdown(countryLabels),
      searches: buildBreakdown(searchTerms, 6),
    },
    recentSessions: sessions.slice(0, 50),
  };
}

export async function getSessionTimeline(
  sessionToken: string
): Promise<{ session: VisitorSession | null; events: AnalyticsEvent[] }> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const [sessRes, evRes] = await Promise.all([
      sb.from("visitor_sessions").select("*").eq("session_token", sessionToken).maybeSingle(),
      sb
        .from("analytics_events")
        .select("*")
        .eq("session_token", sessionToken)
        .order("created_at", { ascending: true }),
    ]);
    return {
      session: (sessRes.data as VisitorSession) || null,
      events: (evRes.data || []) as AnalyticsEvent[],
    };
  }

  const db = readLocalDb();
  const session = db.sessions.find((s) => s.session_token === sessionToken) || null;
  const events = db.events
    .filter((e) => e.session_token === sessionToken)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return { session, events };
}
