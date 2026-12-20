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
  work_stage text not null default 'finished_iterating' check (work_stage in ('early_progress', 'finished_iterating', 'on_hold', 'completed')),
  proudness_level text not null default 'steady' check (proudness_level in ('very_proud', 'steady', 'less_proud')),
  collab_status text not null default 'closed' check (collab_status in ('open_dev', 'open_event', 'closed')),
  featured boolean not null default false,
  sort_order integer not null default 0,
  creator text not null default 'Ikhsan & Catherine',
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
  highlight_note_id text not null default '',
  highlight_note_en text not null default '',
  cta_label_id text not null default '',
  cta_label_en text not null default '',
  tags text[] not null default '{}',
  last_updated_at text not null default '',
  changelog jsonb not null default '[]'::jsonb,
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
  family_photo_url text not null default '/images/family-portrait.jpg',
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
-- Social profile columns (idempotent for existing databases)
alter table public.site_settings add column if not exists studio_instagram_url text not null default '';
alter table public.site_settings add column if not exists studio_github_url text not null default '';
alter table public.site_settings add column if not exists creator_one_instagram_url text not null default '';
alter table public.site_settings add column if not exists creator_one_linkedin_url text not null default '';
alter table public.site_settings add column if not exists creator_two_instagram_url text not null default '';
alter table public.site_settings add column if not exists creator_two_linkedin_url text not null default '';

update public.site_settings set
  hero_desc_id = 'Ruang pamer kecil milik Ikhsan & Catherine. Tempat ngumpulin buku STEM, game belajar interaktif, dan eksperimen web—bisa langsung dibuka lewat browser.',
  hero_desc_en = 'A quiet archive by Ikhsan & Catherine. Home to a published STEM book, interactive learning games, and browser experiments—open and play right in your browser.',
  creator_one_name = 'Ikhsan Firmansyah (San)',
  creator_one_bio_id = 'Membangun game edukasi 3D, PWA, dan eksperimen AI kamera di browser. Semua karya open di GitHub @sikhsanf.',
  creator_one_bio_en = 'Builds 3D educational games, web PWAs, and in-browser camera AI experiments. Everything lives on GitHub @sikhsanf.',
  creator_two_name = 'Catherine Nur Komara',
  creator_two_bio_id = 'Certified STEM Educator dan penulis buku "STEM untuk PAUD & TK" (Cikal Aksara). Mengkurasi materi STEM anak usia dini, kurikulum matematika, dan arah kreatif.',
  creator_two_bio_en = 'Certified STEM Educator and author of "STEM untuk PAUD & TK" (Cikal Aksara). Curates early-childhood STEM, math curriculum, and creative direction.',
  studio_instagram_url = 'https://www.instagram.com/learnersfam/',
  studio_github_url = 'https://github.com/sikhsanf',
  creator_one_instagram_url = 'https://www.instagram.com/ikhsanef/',
  creator_one_linkedin_url = 'https://www.linkedin.com/in/ikhsan-firmansyah/',
  creator_two_instagram_url = '',
  creator_two_linkedin_url = 'https://www.linkedin.com/in/catherine-nur-komara-878a35104/'
where id = 'main' and creator_one_name = 'San';

insert into public.works (slug, catalog_no, category, delivery_type, status, featured, sort_order,
  creator, platform_label, version, url, file_size, cover_image_url, art_preset,
  title_id, title_en, subtitle_id, subtitle_en, tagline_id, tagline_en,
  description_id, description_en, cta_label_id, cta_label_en, tags) values
('stem-untuk-paud-tk', '01', 'education', 'link', 'published', true, 1, 'Catherine Nur Komara', 'Book · Cikal Aksara', '120 hlm · Ed. 2026', 'https://cikalaksara.com/product/stem-untuk-paud-tk/', null, '/images/works/stem-untuk-paud-tk.png', 'flashcards', 'STEM untuk PAUD & TK', 'STEM for Early Childhood', 'Buku terbitan Cikal Aksara', 'Published by Cikal Aksara', '48 topik STEM seru untuk anak usia 4–7 tahun, lengkap dengan video tutorial via QR.', '48 playful STEM topics for ages 4–7, with QR-linked video tutorials.', 'Buku pertama Catherine Nur Komara bersama Cikal Aksara. Berisi 48 topik STEM dengan alur The Why, The Wow, The How, 48 lembar kerja, panduan orang tua, dan video tutorial lewat QR. 120 halaman, ukuran 21×27 cm, ISBN 9786231680624.', 'The first book by Catherine Nur Komara with Cikal Aksara. 48 STEM topics following The Why, The Wow, The How, with 48 worksheets, a parent guide, and QR video tutorials. 120 pages, 21×27 cm, ISBN 9786231680624.', 'Lihat Buku di Cikal Aksara', 'View Book at Cikal Aksara', array['Book', 'STEM', 'Cikal Aksara', 'Ages 4-7', 'Education']),
('farmath', '02', 'education', 'link', 'published', true, 2, 'Ikhsan & Catherine', 'Web PWA', 'v0.4.0', 'https://sikhsanf.github.io/farmath/', null, 'https://sikhsanf.github.io/farmath/icon-512.png', 'math', 'Farmath', 'Farmath', 'Matematika Singapura ala voxel', 'Singapore math in voxel form', 'Belajar matematika Singapura lewat dunia voxel 3D untuk anak usia 4+.', 'Singapore-curriculum math through a 3D voxel world for ages 4+.', 'Game belajar matematika berbasis kurikulum Singapura dengan visual voxel 3D yang ramah anak. Materi ditinjau oleh Catherine.', 'A math learning game based on the Singapore curriculum with child-friendly 3D voxel visuals. Content reviewed by Catherine.', 'Main Farmath', 'Play Farmath', array['Math', 'Voxel', 'PWA', 'Kids', 'Education']),
('mathack-on-titan', '03', 'education', 'link', 'published', false, 3, 'Ikhsan & Catherine', 'Web PWA', 'v1.3.3', 'https://sikhsanf.github.io/mathack-on-titan/', null, 'https://sikhsanf.github.io/mathack-on-titan/icon-512.png', 'iqra', 'Mathack on Titan', 'Mathack on Titan', 'Petualangan matematika voxel', 'Voxel math adventure', 'Petualangan matematika Pre-K/K dengan mode co-op orang tua via WebRTC.', 'A Pre-K/K math adventure with WebRTC parent co-op mode.', 'Petualangan 3D voxel yang melatih matematika dasar untuk anak Pre-K/K, dengan mode co-op supaya orang tua bisa ikut bermain bareng.', 'A 3D voxel adventure teaching early math to Pre-K/K kids, with a co-op mode so parents can play along.', 'Main Sekarang', 'Play Now', array['Math', 'Voxel', 'Co-op', 'Kids', 'PWA']),
('fitquest', '04', 'tools', 'link', 'published', false, 4, 'Ikhsan', 'Web PWA', 'Live', 'https://sikhsanf.github.io/fitquest/', null, 'https://sikhsanf.github.io/fitquest/icon-512.png', 'meal', 'FitQuest', 'FitQuest', 'Olahraga pagi bergamifikasi', 'Gamified morning workout', 'Workout pagi jadi game, dengan AI kamera MediaPipe langsung di browser.', 'Turn your morning workout into a game with in-browser MediaPipe AI.', 'PWA kebugaran harian yang membuat olahraga pagi terasa seperti game, memakai pelacakan gerak MediaPipe lewat kamera.', 'A daily-wellness PWA that gamifies morning workouts using camera-based MediaPipe motion tracking.', 'Buka FitQuest', 'Open FitQuest', array['Fitness', 'MediaPipe', 'AI', 'PWA']),
('shinobi-cam-poc', '05', 'tools', 'link', 'published', false, 5, 'Ikhsan', 'Web PoC', 'PoC', 'https://sikhsanf.github.io/shinobi-cam-poc/', null, null, 'prism', 'Shinobi-Cam PoC', 'Shinobi-Cam PoC', 'FPS ninja dengan gerakan tubuh', 'Body-controlled ninja FPS', 'Eksperimen FPS ninja yang dikontrol lewat tracking kepala dan tangan.', 'A ninja FPS experiment controlled by head and hand tracking.', 'Proof of concept game FPS ninja yang dikendalikan lewat pelacakan kepala dan tangan memakai kamera, berjalan penuh di browser.', 'A proof-of-concept ninja FPS controlled with camera-based head and hand tracking, running entirely in the browser.', 'Coba PoC', 'Try the PoC', array['Computer Vision', 'AI', 'Experiment', 'Game']),
('ezventure', '06', 'games', 'link', 'published', true, 6, 'Ikhsan', 'Web Game', 'Live', 'https://sikhsanf.github.io/ezventure/', null, '/images/works/ezventure-wide.png', 'tebak', 'Ezventure', 'Ezventure', 'RPG voxel co-op 3 pemain', '3-player co-op voxel RPG', 'Petualangan RPG voxel 3D untuk dimainkan bertiga.', 'A 3D voxel RPG adventure for up to three players.', 'Game RPG voxel 3D co-op untuk tiga pemain, dibuat untuk seru-seruan bareng keluarga.', 'A 3D voxel co-op RPG for three players, made for family fun.', 'Main Ezventure', 'Play Ezventure', array['RPG', 'Voxel', 'Co-op', '3D']),
('maimon', '07', 'games', 'link', 'published', true, 7, 'Ikhsan', 'Web Game', 'Edisi Jawa', 'https://sikhsanf.github.io/Maimon/', null, 'https://sikhsanf.github.io/Maimon/icons/icon-512.png', 'aurora', 'Maimon · Edisi Jawa', 'Maimon · Java Edition', 'Diorama edisi Depok', 'Depok edition diorama', 'Game diorama 3D bernuansa lokal Depok, Jawa Barat.', 'A 3D diorama game with a local Depok, West Java flavor.', 'Maimon Edisi Jawa: game diorama 3D yang mengangkat suasana Depok. Matematika bergaya kurikulum Singapura ditinjau oleh Catherine.', 'Maimon Java Edition: a 3D diorama game inspired by Depok, with Singapore-style math reviewed by Catherine.', 'Main Maimon', 'Play Maimon', array['Diorama', '3D', 'Math', 'Game']),
('gembalap', '08', 'games', 'link', 'published', false, 8, 'Ikhsan', 'Web Game', 'v0.5.0', 'https://sikhsanf.github.io/gembalap/', null, 'https://sikhsanf.github.io/gembalap/icon-512.png', 'hopper', 'Gembalap', 'Gembalap', 'Balap kart ala OutRun', 'OutRun-style kart racer', 'Balapan kart arcade bergaya klasik OutRun.', 'An arcade kart racer in classic OutRun style.', 'Game balap kart kasual bergaya OutRun yang langsung bisa dimainkan di browser.', 'A casual OutRun-style kart racing game playable right in the browser.', 'Main Gembalap', 'Play Gembalap', array['Racing', 'Arcade', 'Retro', 'Game']),
('chibi-world', '09', 'games', 'link', 'published', false, 9, 'Ikhsan', 'Web Game', 'Lembah Asal', 'https://sikhsanf.github.io/mainrpg/', null, 'https://sikhsanf.github.io/mainrpg/icon-512.png', 'memory', 'Chibi World: Lembah Asal', 'Chibi World: Origin Valley', 'RPG chibi dengan dukungan gamepad', 'Chibi RPG with gamepad support', 'Jelajahi Lembah Asal dalam dunia chibi yang imut.', 'Explore Origin Valley in a cute chibi world.', 'Game RPG bergaya chibi dengan dunia terbuka kecil dan dukungan gamepad.', 'A chibi-style RPG with a small open world and gamepad support.', 'Main Chibi World', 'Play Chibi World', array['RPG', 'Chibi', 'Gamepad', 'Game']),
('ezhunter', '10', 'games', 'link', 'published', false, 10, 'Ikhsan', 'Web Game', 'Live', 'https://sikhsanf.github.io/ezhunter/', null, 'https://sikhsanf.github.io/ezhunter/icons/icon-512.png', 'qr', 'Ezhunter: Ashen Wilds', 'Ezhunter: Ashen Wilds', 'Survival orang pertama', 'First-person survival', 'Bertahan hidup di Ashen Wilds dari sudut pandang orang pertama.', 'Survive the Ashen Wilds in first person.', 'Game survival sudut pandang orang pertama yang berlatar Ashen Wilds, dimainkan langsung di browser.', 'A first-person survival game set in the Ashen Wilds, playable in the browser.', 'Main Ezhunter', 'Play Ezhunter', array['Survival', 'FPS', '3D', 'Game'])
on conflict (slug) do nothing;
