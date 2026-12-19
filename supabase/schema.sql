-- =============================================================================
-- LearnersFam Digital Archive & Gallery (learnersfam.my.id)
-- Idempotent Supabase SQL Schema, RLS Policies, Storage Bucket & Bilingual Seed
-- Run this entire script inside Supabase Dashboard -> SQL Editor
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helper: updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Table: works (bilingual catalog items)
-- -----------------------------------------------------------------------------
create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  catalog_no text not null default '01',
  category text not null check (category in ('education', 'tools', 'games')),
  delivery_type text not null check (delivery_type in ('link', 'download')),
  status text not null default 'published' check (status in ('published', 'draft', 'archived')),
  featured boolean not null default false,
  sort_order integer not null default 0,
  creator text not null default 'San & Istri',
  platform_label text not null default 'Web App',
  version text not null default 'v1.0',
  url text not null default '',
  file_size text,
  cover_image_url text,
  gallery_images jsonb not null default '[]'::jsonb,
  art_preset text not null default 'aurora',
  title_id text not null,
  title_en text not null default '',
  subtitle_id text not null default '',
  subtitle_en text not null default '',
  tagline_id text not null default '',
  tagline_en text not null default '',
  description_id text not null default '',
  description_en text not null default '',
  cta_label_id text not null default '',
  cta_label_en text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_works_updated_at on public.works;
create trigger trg_works_updated_at
  before update on public.works
  for each row execute function public.set_updated_at();

create index if not exists idx_works_status_sort on public.works(status, sort_order, created_at desc);
create index if not exists idx_works_category on public.works(category);

-- -----------------------------------------------------------------------------
-- 3. Table: site_settings (singleton 'main' for Hero & Manifesto)
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key default 'main',
  studio_name text not null default 'LearnersFam',
  domain text not null default 'learnersfam.my.id',
  contact_email text not null default 'hello@learnersfam.my.id',
  hero_eyebrow_id text not null default 'Koleksi Permanen · Ed. 2026',
  hero_eyebrow_en text not null default 'Permanent Collection · Ed. 2026',
  hero_title_id text not null default 'Karya digital dari',
  hero_title_en text not null default 'Digital works crafted by',
  hero_accent_id text not null default 'dua pikiran yang penasaran.',
  hero_accent_en text not null default 'two curious minds.',
  hero_desc_id text not null default 'Ruang pamer kecil milik San & Istri. Tempat ngumpulin semua aplikasi belajar, tools harian yang praktis, dan game hiburan—bisa langsung dibuka via web atau di-download.',
  hero_desc_en text not null default 'A quiet digital archive by San & Wife. Gathering our interactive learning apps, calm everyday tools, and casual family games—available on the web or ready to download.',
  manifesto_quote_id text not null default 'Bukan sekadar katalog aplikasi—melainkan arsip rasa ingin tahu yang kami bangun pelan-pelan di rumah.',
  manifesto_quote_en text not null default 'More than a software catalog—this is a living archive of curiosity built slowly together at home.',
  creator_one_name text not null default 'San',
  creator_one_bio_id text not null default 'Merancang arsitektur, eksperimen teknologi, automation, dan utilitas praktis buat kerja maupun keseharian.',
  creator_one_bio_en text not null default 'Architecting products, technology experiments, automation, and calm practical utilities for everyday workflows.',
  creator_two_name text not null default 'Istri',
  creator_two_bio_id text not null default 'Mengkurasi materi edukasi, UX ramah anak, dan arah kreatif supaya tiap karya terasa hangat dan gampang dipakai.',
  creator_two_bio_en text not null default 'Curating educational concepts, child-friendly UX, and creative direction so every piece feels warm and approachable.',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Table: visitor_sessions
-- -----------------------------------------------------------------------------
create table if not exists public.visitor_sessions (
  id uuid primary key default gen_random_uuid(),
  session_token text unique not null,
  visitor_id text not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  duration_seconds integer not null default 0,
  page_views integer not null default 1,
  entry_path text not null default '/',
  last_path text not null default '/',
  referrer text not null default 'Direct',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device_type text not null default 'desktop',
  browser text not null default 'Unknown',
  os text not null default 'Unknown',
  country text not null default 'Unknown',
  city text not null default 'Unknown',
  language text not null default 'id',
  screen_size text not null default '',
  is_returning boolean not null default false
);

create index if not exists idx_sessions_last_seen on public.visitor_sessions(last_seen_at desc);
create index if not exists idx_sessions_started_at on public.visitor_sessions(started_at desc);
create index if not exists idx_sessions_visitor_id on public.visitor_sessions(visitor_id);

-- -----------------------------------------------------------------------------
-- 5. Table: analytics_events
-- -----------------------------------------------------------------------------
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  session_token text not null references public.visitor_sessions(session_token) on delete cascade,
  visitor_id text not null,
  event_type text not null,
  work_id uuid references public.works(id) on delete set null,
  work_slug text,
  work_title text,
  path text not null default '/',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_created_at on public.analytics_events(created_at desc);
create index if not exists idx_events_session_token on public.analytics_events(session_token);
create index if not exists idx_events_work_slug on public.analytics_events(work_slug);

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS)
--    - Public can read ONLY published works and site_settings.
--    - Sessions & analytics events have NO anon policies; server routes use
--      SUPABASE_SERVICE_ROLE_KEY which bypasses RLS safely.
-- -----------------------------------------------------------------------------
alter table public.works enable row level security;
alter table public.site_settings enable row level security;
alter table public.visitor_sessions enable row level security;
alter table public.analytics_events enable row level security;

drop policy if exists "Public can view published works" on public.works;
create policy "Public can view published works"
  on public.works for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Public can view site settings" on public.site_settings;
create policy "Public can view site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

-- -----------------------------------------------------------------------------
-- 7. Storage Bucket: learnersfam-assets (covers, screenshots, PDF/APK/XLSX)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('learnersfam-assets', 'learnersfam-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read learnersfam assets" on storage.objects;
create policy "Public read learnersfam assets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'learnersfam-assets');

-- -----------------------------------------------------------------------------
-- 8. Seed Data (idempotent)
-- -----------------------------------------------------------------------------
insert into public.site_settings (id)
values ('main')
on conflict (id) do nothing;

insert into public.works (
  slug, catalog_no, category, delivery_type, status, featured, sort_order,
  creator, platform_label, version, url, file_size, art_preset,
  title_id, title_en, subtitle_id, subtitle_en, tagline_id, tagline_en,
  description_id, description_en, cta_label_id, cta_label_en, tags
) values
(
  'iqra-spark', '01', 'education', 'link', 'published', true, 1,
  'San & Istri', 'Web App', 'v1.4', 'https://learnersfam.my.id', null, 'iqra',
  'Iqra Spark', 'Iqra Spark',
  'Belajar hijaiyah interaktif', 'Interactive hijaiyah study',
  'Latihan huruf hijaiyah dengan audio jernih dan ritme belajar tenang.',
  'Calm hijaiyah letter practice paired with clear audio and gentle pacing.',
  'Ruang belajar membaca huruf hijaiyah yang ramah anak tanpa distraksi visual berlebihan. Dilengkapi pelafalan suara, kuis ringan, dan sistem bintang harian.',
  'A child-friendly space for practicing Arabic hijaiyah letters without visual noise. Includes clear pronunciation audio, light quizzes, and daily star tracking.',
  'Buka Web App', 'Launch Web App', array['Education', 'Audio', 'Kids', 'PWA']
),
(
  'math-sprint', '02', 'education', 'link', 'published', false, 2,
  'San', 'Web App', 'v2.0', 'https://learnersfam.my.id', null, 'math',
  'Math Sprint 60s', 'Math Sprint 60s',
  'Latihan ritme berhitung cepat', 'Rhythm of numbers',
  'Drill berhitung cepat 60 detik dengan level kesulitan adaptif.',
  'A 60-second mental math drill featuring adaptive difficulty tiers.',
  'Eksperimen belajar berhitung singkat yang dikemas seperti permainan ritme. Cukup 5 menit sehari untuk melatih tambah, kurang, kali, dan bagi.',
  'A focused mental arithmetic exercise framed like a brief rhythm session. Five minutes a day to sharpen addition, subtraction, multiplication, and division.',
  'Mulai Latihan', 'Start Practice', array['Mathematics', 'Offline-ready', 'Kids']
),
(
  'bilingual-flashcards', '03', 'education', 'download', 'published', false, 3,
  'Istri', 'PDF Pack', 'Ed. 2026', 'https://learnersfam.my.id', '8.2 MB', 'flashcards',
  'Bilingual Flashcards', 'Bilingual Flashcards',
  'Edisi cetak A4 siap pakai', 'Printed A4 edition',
  '120+ kartu kosakata Indonesia–Inggris siap cetak di rumah.',
  '120+ Indonesian–English vocabulary cards formatted for home printing.',
  'Koleksi kartu belajar bertipografi lembut bertema hewan, buah, dan aktivitas harian. Presisi ukuran A4 supaya gampang di-print dan dipakai bareng anak.',
  'A soft-typeset deck of illustrated vocabulary cards covering animals, fruit, and daily routines. Sized accurately for A4 home printing.',
  'Download PDF', 'Download PDF', array['Printable', 'Bilingual', 'A4 PDF']
),
(
  'tajwid-quick-guide', '04', 'education', 'link', 'published', false, 4,
  'San & Istri', 'Web App', 'v1.1', 'https://learnersfam.my.id', null, 'tajwid',
  'Tajwid Quick Guide', 'Tajwid Quick Guide',
  'Indeks visual hukum tajwid', 'Visual reading index',
  'Ringkasan aturan tajwid dengan color-coding yang nyaman di mata.',
  'A visual summary of tajwid rules using calm, readable color coding.',
  'Referensi cepat hukum bacaan tajwid yang fokus ke keterbacaan. Membantu mengulang kaidah dasar lewat contoh jelas dan kontras warna tenang.',
  'A quick reference guide prioritizing legibility and calm contrast, helping learners revisit core recitation rules through clear annotated examples.',
  'Buka Panduan', 'Open Guide', array['Reference', 'Visual Guide']
),
(
  'notakilat', '05', 'tools', 'link', 'published', false, 5,
  'San', 'Web App', 'v1.2', 'https://learnersfam.my.id', null, 'notakilat',
  'NotaKilat', 'NotaKilat',
  'Generator invoice PDF instan', 'Minimal invoice press',
  'Bikin invoice dan nota PDF rapi langsung dari HP tanpa login.',
  'Compose clean PDF invoices and receipts straight from mobile with no login.',
  'Tool ringan buat menyusun invoice rapi dalam hitungan detik. Semua data tersimpan lokal di browser jadi lebih cepat dan aman untuk privasi.',
  'A lightweight utility for generating crisp invoices in seconds. All records remain local in your browser for speed and privacy.',
  'Buka NotaKilat', 'Open NotaKilat', array['Utility', 'No-Login', 'PDF']
),
(
  'meal-budget-kit', '06', 'tools', 'download', 'published', false, 6,
  'Istri', 'XLSX Kit', 'v3.1', 'https://learnersfam.my.id', '1.4 MB', 'meal',
  'Weekly Meal & Budget Kit', 'Weekly Meal & Budget Kit',
  'Template menu & belanja keluarga', 'Household spreadsheet',
  'Template menu keluarga 7 hari dengan rekap belanja otomatis.',
  'A seven-day family meal planner linked to an automated grocery budget.',
  'Spreadsheet praktis yang menghubungkan jadwal masakan mingguan langsung ke daftar belanja dan estimasi anggaran pasar.',
  'A calm household workbook connecting weekly meal schedules directly to grocery checklists and market budget estimates.',
  'Download XLSX', 'Download XLSX', array['Household', 'Spreadsheet', 'Budget']
),
(
  'qr-studio-lite', '07', 'tools', 'link', 'published', false, 7,
  'San', 'Web App', 'v1.0', 'https://learnersfam.my.id', null, 'qr',
  'QR Studio Lite', 'QR Studio Lite',
  'Generator QR vektor bersih', 'Vector code generator',
  'Generate QR code WiFi, link, dan vCard dalam format SVG/PNG.',
  'Create clean WiFi, URL, and vCard QR codes in SVG and PNG formats.',
  'Utilitas tanpa watermark dan tanpa iklan. Mendukung export vektor SVG tajam buat cetak maupun PNG resolusi tinggi.',
  'An ad-free, watermark-free generator supporting crisp SVG vectors for print alongside high-resolution PNG downloads.',
  'Buka QR Studio', 'Open QR Studio', array['Vector', 'SVG/PNG', 'Utility']
),
(
  'tebak-kata-keluarga', '08', 'games', 'link', 'published', true, 8,
  'San & Istri', 'Web Game', 'v1.5', 'https://learnersfam.my.id', null, 'tebak',
  'Tebak Kata Keluarga', 'Tebak Kata Keluarga',
  'Party game ruang tamu', 'Living-room party piece',
  'Game tebak kata penuh tawa buat dimainkan rame-rame di rumah.',
  'A lively charades and word-guessing game built for family gatherings.',
  'Terinspirasi permainan kumpul keluarga—berisi ratusan kata kategori makanan, film, hewan, dan istilah lokal Indonesia.',
  'Inspired by classic living-room games, packed with hundreds of curated prompts across food, cinema, nature, and local culture.',
  'Main Sekarang', 'Play Now', array['Party', 'Family', 'Web Game']
),
(
  'block-hopper', '09', 'games', 'download', 'published', false, 9,
  'San', 'Android APK', 'v0.9 Beta', 'https://learnersfam.my.id', '14.5 MB', 'hopper',
  'Block Hopper', 'Block Hopper',
  'Arcade satu jari offline', 'One-touch study in gravity',
  'Arcade lompat balok minimalis satu jari, ringan & offline.',
  'A minimalist one-touch jumping arcade designed for quick offline breaks.',
  'Studi kecil soal fisika lompatan dan irama. Cukup satu sentuhan buat melompat melewati balok warna hangat saat lagi nunggu.',
  'A compact study in jump rhythm and momentum. A single tap guides you across warm geometric blocks—lightweight and playable offline.',
  'Download APK', 'Download APK', array['Arcade', 'Android', 'Offline']
),
(
  'memory-flip-animals', '10', 'games', 'link', 'published', true, 10,
  'Istri', 'Web Game', 'v1.1', 'https://learnersfam.my.id', null, 'memory',
  'Memory Flip Animals', 'Memory Flip Animals',
  'Permainan mencocokkan kartu', 'Quiet card matching',
  'Asah ingatan visual dengan kartu ilustratif dan tiga level.',
  'Train visual memory through illustrated card pairs across three tiers.',
  'Permainan santai tanpa tekanan skor berlebihan. Tersedia susunan grid 4×3, 4×4, dan 6×4 yang cocok buat anak sampai orang dewasa.',
  'A relaxed matching game free of harsh timers, available in 4×3, 4×4, and 6×4 layouts for both children and adults.',
  'Main Sekarang', 'Play Now', array['Memory', 'Kids', 'Casual']
)
on conflict (slug) do nothing;
