# LearnersFam — Digital Archive & Gallery (`learnersfam.my.id`)

A bilingual (`ID` mix & `EN` full) art-gallery showcase for digital works built by San & Wife—featuring **Education**, **Tools**, and **Play & Games** wings, plus an integrated **Studio CMS & Visitor Session Analytics** dashboard built for **GitHub + Vercel + Supabase**.

## Stack
- **Framework:** Next.js 15 (App Router, TypeScript strict)
- **Styling:** Tailwind CSS v3.4 + custom animated gallery ambient light wash & organic SVG paper grain
- **Typography:** Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono (`next/font/google`)
- **Database & Storage:** Supabase (Postgres + RLS + Storage bucket `learnersfam-assets`) with automatic local preview fallback
- **Auth:** HMAC-SHA256 signed HttpOnly cookie for `/admin` CMS
- **Analytics:** Custom lightweight first-party session & event tracker (`visitor_sessions` + `analytics_events`) with `sendBeacon` support

---

## 1. Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the public gallery and `http://localhost:3000/admin` for the Studio CMS.

When Supabase env vars are not configured yet, the app automatically runs in **Local Preview Mode** (in-memory + `/tmp/learnersfam-local-db.json`). Default preview login in **non-production** when `ADMIN_PASSWORD` is unset:
- Email: `san@learnersfam.my.id`
- Password: `learnersfam2026`

> In production (`NODE_ENV=production`), login is **disabled** until `ADMIN_PASSWORD` is explicitly set in environment variables.

---

## 2. Supabase Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor → New Query**.
3. Paste and run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `works`, `site_settings`, `visitor_sessions`, and `analytics_events` tables with indexes and `updated_at` triggers.
   - Enables **Row Level Security** (public can only read published `works` and `site_settings`; sessions/events are strictly server-only via `SUPABASE_SERVICE_ROLE_KEY`).
   - Creates public Storage bucket `learnersfam-assets` for cover images, screenshots, and downloadable files (`PDF`, `APK`, `XLSX`, etc.).
   - Seeds the default studio settings and 10 bilingual works idempotently.
4. Copy these keys from **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

---

## 3. Deploy to Vercel via GitHub

1. Push this repository to GitHub (e.g., `sikhsanf/learnersfam`).
2. Import the repo in [Vercel](https://vercel.com/new).
3. Add the following **Environment Variables** in Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
ADMIN_EMAIL=san@learnersfam.my.id
ADMIN_PASSWORD=your_strong_password
ADMIN_SESSION_SECRET=long_random_hex_string_min_32_chars
NEXT_PUBLIC_SITE_URL=https://learnersfam.my.id
```

4. Deploy!

---

## 4. Connect `learnersfam.my.id` from IDCloudHost (Keep Email Safe!)

Because `learnersfam.my.id` is also used for email at IDCloudHost:
1. In Vercel → **Project Settings → Domains**, add `learnersfam.my.id` and `www.learnersfam.my.id`.
2. In IDCloudHost DNS Zone Editor, **only update web records**:
   - `A` record for `@` → Vercel IP shown in dashboard (usually `76.76.21.21`)
   - `CNAME` record for `www` → `cname.vercel-dns.com`
3. **DO NOT modify or delete** any `MX`, `TXT` (`SPF`, `DKIM`, `DMARC`) records so your email continues receiving and sending cleanly.

---

## Features Overview

- **Public Gallery (`/`):**
  - Single-line responsive masthead (`whitespace-nowrap`, no wrapping at desktop, tablet, or mobile) with sliding gradient nav underline
  - Bilingual switcher (`ID` mix & `EN` full) persisted in `localStorage`
  - Animated Turrell-inspired ambient light wash over warm ivory canvas
  - Section 1 Hero Light Box (Who We Are) with auto-rotating featured plate
  - 3 Exhibition Wings: **Education**, **Tools & Utilities** (archival index layout), **Play & Games**
  - Expandable search drawer, Medium filter (`All` / `Web Link` / `Download`), Saved collection (`localStorage`)
  - Monograph Detail Modal with shareable `?work=<slug>` deep links, screenshot switcher, and analytics tracking

- **Studio CMS & Visitor Analytics (`/admin`):**
  - **Analytics & Sessions:** Live Now (5m), Total Sessions (New vs Returning), Unique Visitors, Avg Duration, Opens/Downloads, Daily Chart, Top Works, Device/Language/Referrer/Location/Browser/Search breakdowns, CSV export, and clickable **Session Journey Timeline Drawer**
  - **Works Catalog:** Full bilingual CRUD, Publish/Draft & Featured toggles, cover image upload, gallery screenshots upload, downloadable file upload, 12 bespoke geometric SVG art presets
  - **Studio Settings:** Bilingual editor for hero headline, intro copy, manifesto quote, and creator bios
