export type Language = "id" | "en";

export type WorkCategory = "education" | "tools" | "games";
export type DeliveryType = "link" | "download";
export type WorkStatus = "published" | "draft" | "archived";
export type WorkStage = "early_progress" | "finished_iterating" | "on_hold" | "completed";
export type ProudnessLevel = "very_proud" | "steady" | "less_proud";
export type CollabStatus = "open_dev" | "open_event" | "closed";

export type ArtPreset =
  | "iqra"
  | "math"
  | "flashcards"
  | "tajwid"
  | "notakilat"
  | "meal"
  | "qr"
  | "tebak"
  | "hopper"
  | "memory"
  | "aurora"
  | "prism";

export interface GalleryImage {
  url: string;
  label_id: string;
  label_en: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  summary_id: string;
  summary_en: string;
}

export interface Work {
  id: string;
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
  file_size: string | null;
  cover_image_url: string | null;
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
  tags: string[];
  last_updated_at: string;
  changelog: ChangelogEntry[];
  created_at: string;
  updated_at: string;
}

export type WorkInput = Omit<Work, "id" | "created_at" | "updated_at">;

export interface SiteSettings {
  id: string;
  studio_name: string;
  domain: string;
  contact_email: string;
  family_photo_url: string;
  hero_eyebrow_id: string;
  hero_eyebrow_en: string;
  hero_title_id: string;
  hero_title_en: string;
  hero_accent_id: string;
  hero_accent_en: string;
  hero_desc_id: string;
  hero_desc_en: string;
  manifesto_quote_id: string;
  manifesto_quote_en: string;
  creator_one_name: string;
  creator_one_bio_id: string;
  creator_one_bio_en: string;
  creator_two_name: string;
  creator_two_bio_id: string;
  creator_two_bio_en: string;
  studio_instagram_url: string;
  studio_github_url: string;
  creator_one_instagram_url: string;
  creator_one_linkedin_url: string;
  creator_two_instagram_url: string;
  creator_two_linkedin_url: string;
  updated_at: string;
}

export interface VisitorSession {
  id: string;
  session_token: string;
  visitor_id: string;
  started_at: string;
  last_seen_at: string;
  duration_seconds: number;
  page_views: number;
  entry_path: string;
  last_path: string;
  referrer: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device_type: "desktop" | "mobile" | "tablet";
  browser: string;
  os: string;
  country: string;
  city: string;
  language: Language;
  screen_size: string;
  is_returning: boolean;
}

export type AnalyticsEventType =
  | "page_view"
  | "heartbeat"
  | "work_view"
  | "work_open"
  | "work_download"
  | "work_save"
  | "work_share"
  | "search"
  | "wing_switch"
  | "language_switch"
  | "manifesto_open";

export interface AnalyticsEvent {
  id: string;
  session_token: string;
  visitor_id: string;
  event_type: AnalyticsEventType | string;
  work_id: string | null;
  work_slug: string | null;
  work_title: string | null;
  path: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface BreakdownItem {
  label: string;
  count: number;
  pct: number;
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  sessions: number;
  interactions: number;
}

export interface TopWorkStat {
  slug: string;
  title: string;
  category: string;
  views: number;
  opens: number;
  downloads: number;
  shares: number;
  conversionPct: number;
}

export interface AnalyticsSummary {
  range: "24h" | "7d" | "30d" | "all";
  dataSource: "supabase" | "local";
  kpis: {
    liveNow: number;
    totalSessions: number;
    newSessions: number;
    returningSessions: number;
    returningPct: number;
    uniqueVisitors: number;
    avgDurationSeconds: number;
    totalPageViews: number;
    totalWorkOpens: number;
    totalDownloads: number;
  };
  dailySeries: DailySeriesPoint[];
  topWorks: TopWorkStat[];
  breakdowns: {
    devices: BreakdownItem[];
    browsers: BreakdownItem[];
    languages: BreakdownItem[];
    referrers: BreakdownItem[];
    countries: BreakdownItem[];
    searches: BreakdownItem[];
  };
  recentSessions: VisitorSession[];
}
