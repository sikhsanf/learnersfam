"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Award, Search, X } from "lucide-react";
import { AnalyticsTracker, trackClientEvent } from "@/components/AnalyticsTracker";
import { WorkVisual } from "@/components/ArtPlates";
import { formatShortDate, pickLang, UI_COPY } from "@/lib/i18n";
import type { Language, SiteSettings, Work, WorkCategory } from "@/types";

type NavCategory = "all" | WorkCategory | "saved";
type DeliveryFilter = "all" | "link" | "download";

const WING_DOTS: Record<WorkCategory, string> = {
  education: "#0F766E",
  tools: "#4338CA",
  games: "#BE123C",
};

interface GalleryClientProps {
  initialWorks: Work[];
  settings: SiteSettings;
}

export function GalleryClient({ initialWorks, settings }: GalleryClientProps) {
  const [lang, setLang] = useState<Language>("id");
  const [activeCat, setActiveCat] = useState<NavCategory>("all");
  const [activeType, setActiveType] = useState<DeliveryFilter>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [selectedWork, setSelectedWork] = useState<Work | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [manifestoOpen, setManifestoOpen] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [navIndicator, setNavIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const navRef = useRef<HTMLElement | null>(null);
  const navBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchDebounceRef = useRef<number | null>(null);

  const t = UI_COPY[lang];

  // Hydrate persisted language, saved collection, and deep-linked work (?work=slug)
  useEffect(() => {
    const storedLang = window.localStorage.getItem("lf_lang");
    if (storedLang === "en" || storedLang === "id") {
      setLang(storedLang);
    }
    try {
      const rawSaved = JSON.parse(window.localStorage.getItem("lf_saved_slugs") || "[]");
      if (Array.isArray(rawSaved)) setSavedSlugs(rawSaved.map(String));
    } catch {
      // Ignore malformed storage
    }
    const params = new URLSearchParams(window.location.search);
    const workSlug = params.get("work");
    if (workSlug) {
      const found = initialWorks.find((w) => w.slug === workSlug);
      if (found) setSelectedWork(found);
    }
  }, [initialWorks]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  // Recalculate sliding underline accurately with fonts & resize awareness
  const updateNavIndicator = useCallback(() => {
    const container = navRef.current;
    const activeEl = navBtnRefs.current[activeCat];
    if (!container || !activeEl) return;
    const cRect = container.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    setNavIndicator({
      left: aRect.left - cRect.left,
      width: aRect.width,
      ready: true,
    });
  }, [activeCat]);

  useEffect(() => {
    const raf = requestAnimationFrame(updateNavIndicator);
    const onResize = () => updateNavIndicator();
    window.addEventListener("resize", onResize);

    let observer: ResizeObserver | null = null;
    if (navRef.current && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateNavIndicator);
      observer.observe(navRef.current);
    }

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(updateNavIndicator).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [updateNavIndicator, lang, savedSlugs.length]);

  // Featured hero rotation
  const featuredWorks = useMemo(() => {
    const feat = initialWorks.filter((w) => w.featured);
    return feat.length > 0 ? feat : initialWorks.slice(0, 3);
  }, [initialWorks]);

  useEffect(() => {
    if (featuredWorks.length <= 1 || heroPaused) return;
    const id = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % featuredWorks.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [featuredWorks.length, heroPaused]);

  const currentHero = featuredWorks[heroIdx % Math.max(1, featuredWorks.length)] || null;

  // Toggle bilingual mode
  const handleLangChange = (next: Language) => {
    if (next === lang) return;
    setLang(next);
    window.localStorage.setItem("lf_lang", next);
    trackClientEvent("language_switch", { language: next, metadata: { lang: next } });
  };

  // Search tracking (debounced)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) return;
    if (searchDebounceRef.current) window.clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = window.setTimeout(() => {
      trackClientEvent("search", { language: lang, metadata: { query: q } });
    }, 800);
    return () => {
      if (searchDebounceRef.current) window.clearTimeout(searchDebounceRef.current);
    };
  }, [searchQuery, lang]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedWork) closeWorkModal();
        if (manifestoOpen) setManifestoOpen(false);
        if (searchOpen) {
          setSearchOpen(false);
          setSearchQuery("");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Save/bookmark toggle
  const toggleSave = (work: Work) => {
    setSavedSlugs((prev) => {
      const exists = prev.includes(work.slug);
      const next = exists ? prev.filter((s) => s !== work.slug) : [...prev, work.slug];
      window.localStorage.setItem("lf_saved_slugs", JSON.stringify(next));
      showToast(exists ? t.removedToast : t.savedToast);
      if (!exists) {
        trackClientEvent("work_save", {
          work_id: work.id,
          work_slug: work.slug,
          work_title: pickLang(lang, work.title_id, work.title_en),
          language: lang,
        });
      }
      return next;
    });
  };

  const openWorkModal = (work: Work) => {
    setSelectedWork(work);
    setActiveSlide(0);
    const url = new URL(window.location.href);
    url.searchParams.set("work", work.slug);
    window.history.replaceState({}, "", url.toString());
    trackClientEvent("work_view", {
      work_id: work.id,
      work_slug: work.slug,
      work_title: pickLang(lang, work.title_id, work.title_en),
      language: lang,
    });
  };

  const closeWorkModal = () => {
    setSelectedWork(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("work");
    window.history.replaceState({}, "", url.toString());
  };

  const handleCatChange = (cat: NavCategory) => {
    setActiveCat(cat);
    trackClientEvent("wing_switch", { language: lang, metadata: { category: cat } });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReset = () => {
    setActiveCat("all");
    setActiveType("all");
    setSearchQuery("");
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyText = (text: string, msg: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(msg);
  };

  // Filtered works
  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialWorks.filter((w) => {
      const matchCat =
        activeCat === "all"
          ? true
          : activeCat === "saved"
            ? savedSlugs.includes(w.slug)
            : w.category === activeCat;
      const matchType = activeType === "all" || w.delivery_type === activeType;
      const matchQ =
        !q ||
        w.title_id.toLowerCase().includes(q) ||
        w.title_en.toLowerCase().includes(q) ||
        w.subtitle_id.toLowerCase().includes(q) ||
        w.subtitle_en.toLowerCase().includes(q) ||
        w.tagline_id.toLowerCase().includes(q) ||
        w.tagline_en.toLowerCase().includes(q) ||
        w.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchCat && matchType && matchQ;
    });
  }, [initialWorks, activeCat, activeType, searchQuery, savedSlugs]);

  const formatBadge = (w: Work) => {
    if (w.delivery_type === "download") {
      return w.file_size ? `${w.platform_label} · ${w.file_size}` : w.platform_label;
    }
    return w.platform_label || t.modal.webEdition;
  };

  const socialLinks = useMemo(
    () =>
      [
        { label: "IG @learnersfam", url: settings.studio_instagram_url },
        { label: "IG @ikhsanef", url: settings.creator_one_instagram_url },
        { label: "LinkedIn · Ikhsan", url: settings.creator_one_linkedin_url },
        { label: "LinkedIn · Catherine", url: settings.creator_two_linkedin_url },
        { label: "IG · Catherine", url: settings.creator_two_instagram_url },
        { label: "GitHub", url: settings.studio_github_url },
      ].filter((item) => Boolean(item.url && item.url.trim())),
    [
      settings.studio_instagram_url,
      settings.creator_one_instagram_url,
      settings.creator_one_linkedin_url,
      settings.creator_two_linkedin_url,
      settings.creator_two_instagram_url,
      settings.studio_github_url,
    ]
  );

  const navItems: { key: NavCategory; label: string }[] = [
    { key: "all", label: t.nav.all },
    { key: "education", label: t.nav.education },
    { key: "tools", label: t.nav.tools },
    { key: "games", label: t.nav.games },
    { key: "saved", label: t.nav.saved },
  ];

  const wings: { key: WorkCategory; mode: "gallery" | "index" }[] = [
    { key: "education", mode: "gallery" },
    { key: "tools", mode: "index" },
    { key: "games", mode: "gallery" },
  ];

  // Build slides inside monograph modal
  const modalSlides = useMemo(() => {
    if (!selectedWork) return [];
    const base: { label: string; coverImageUrl: string | null }[] = [
      {
        label: t.modal.defaultPlate,
        coverImageUrl: selectedWork.cover_image_url,
      },
    ];
    for (let i = 0; i < selectedWork.gallery_images.length; i++) {
      const img = selectedWork.gallery_images[i];
      base.push({
        label: pickLang(lang, img.label_id, img.label_en) || t.modal.plateLabel(i + 1),
        coverImageUrl: img.url,
      });
    }
    return base;
  }, [selectedWork, lang, t.modal]);

  return (
    <div className="min-h-screen relative">
      <AnalyticsTracker language={lang} />

      {/* Animated James Turrell-inspired Moving Ambient Light Wash */}
      <div className="ambient-wash" aria-hidden="true">
        <div className="wash-orb orb-violet" />
        <div className="wash-orb orb-rose" />
        <div className="wash-orb orb-teal" />
        <div className="wash-orb orb-gold" />
      </div>
      <div className="paper-grain" aria-hidden="true" />

      <div className="relative z-10">
        {/* Subtle Moving Silk Top Ribbon */}
        <div className="h-[3px] w-full silk-bar" />

        {/* SINGLE-ROW RESPONSIVE MASTHEAD (Zero Wrapping Guaranteed) */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/80 backdrop-blur-xl rule-b">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10">
            <div className="h-16 lg:h-[74px] flex lg:grid lg:grid-cols-[1fr_auto_1fr] items-center justify-between gap-4">
              {/* Left: Wordmark */}
              <div className="flex items-center min-w-0 justify-self-start">
                <button
                  onClick={handleReset}
                  className="flex items-baseline gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0 group"
                >
                  <span className="font-serif text-[22px] sm:text-[26px] tracking-[-0.02em] text-obsidian leading-none">
                    {settings.studio_name}
                  </span>
                  <span className="hidden sm:inline text-[11px] uppercase tracking-[0.2em] text-muted leading-none">
                    {t.archiveLabel}
                  </span>
                </button>
              </div>

              {/* Center: Single-line Desktop Navigation (lg+) */}
              <nav
                ref={navRef}
                className="hidden lg:flex items-center justify-center gap-7 relative"
                aria-label="Gallery navigation"
              >
                {navIndicator.ready && (
                  <span
                    className="nav-line silk-bar absolute left-0 -bottom-[10px] h-[2px] rounded-full pointer-events-none"
                    style={{
                      width: `${navIndicator.width}px`,
                      transform: `translateX(${navIndicator.left}px)`,
                    }}
                  />
                )}
                {navItems.map((item) => {
                  const isActive = activeCat === item.key;
                  return (
                    <button
                      key={item.key}
                      ref={(el) => {
                        navBtnRefs.current[item.key] = el;
                      }}
                      onClick={() => handleCatChange(item.key)}
                      className={`whitespace-nowrap shrink-0 py-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? "text-obsidian font-semibold"
                          : "text-muted hover:text-obsidian font-medium"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.key === "saved" && savedSlugs.length > 0 && (
                        <span className="text-[10px] font-mono text-crimsonWing tabular-nums">
                          ({savedSlugs.length})
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Right: Search, ID/EN Toggle, Manifesto, Studio Link */}
              <div className="flex items-center gap-3 sm:gap-4 justify-self-end shrink-0">
                <button
                  onClick={() => {
                    const next = !searchOpen;
                    setSearchOpen(next);
                    if (next) window.setTimeout(() => searchInputRef.current?.focus(), 160);
                  }}
                  className="p-2 text-obsidian/75 hover:text-obsidian transition cursor-pointer shrink-0"
                  aria-label="Search works"
                  title="Search"
                >
                  <Search className="w-4 h-4 stroke-[1.6]" />
                </button>

                {/* Crisp ID / EN Switcher */}
                <div
                  className="flex items-center rounded-full border border-obsidian/15 bg-paper/75 p-0.5 text-[10px] font-semibold tracking-[0.12em] shrink-0"
                  role="group"
                  aria-label="Language"
                >
                  <button
                    onClick={() => handleLangChange("id")}
                    className={`px-2 py-1 rounded-full transition cursor-pointer whitespace-nowrap ${
                      lang === "id" ? "bg-obsidian text-ivory" : "text-muted hover:text-obsidian"
                    }`}
                  >
                    ID
                  </button>
                  <button
                    onClick={() => handleLangChange("en")}
                    className={`px-2 py-1 rounded-full transition cursor-pointer whitespace-nowrap ${
                      lang === "en" ? "bg-obsidian text-ivory" : "text-muted hover:text-obsidian"
                    }`}
                  >
                    EN
                  </button>
                </div>

                <button
                  onClick={() => {
                    setManifestoOpen(true);
                    trackClientEvent("manifesto_open", { language: lang });
                  }}
                  className="hidden sm:inline-block whitespace-nowrap shrink-0 text-[11px] uppercase tracking-[0.16em] text-obsidian hover:opacity-60 transition cursor-pointer border-b border-obsidian/35 pb-0.5"
                >
                  {t.nav.manifesto}
                </button>

                <Link
                  href="/admin"
                  className="hidden md:inline-block whitespace-nowrap shrink-0 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-obsidian transition"
                  title="Open CMS Studio"
                >
                  {t.nav.studio}
                </Link>
              </div>
            </div>

            {/* Tablet & Mobile Single-line Scrollable Wing Strip (< lg) */}
            <nav
              className="lg:hidden flex items-center gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar pb-2.5 whitespace-nowrap"
              aria-label="Mobile gallery navigation"
            >
              {navItems.map((item) => {
                const isActive = activeCat === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => handleCatChange(item.key)}
                    className={`whitespace-nowrap shrink-0 text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.16em] pb-1 border-b transition-colors cursor-pointer ${
                      isActive
                        ? "text-obsidian border-obsidian font-semibold"
                        : "text-muted border-transparent font-medium"
                    }`}
                  >
                    {item.label}
                    {item.key === "saved" && savedSlugs.length > 0 ? ` (${savedSlugs.length})` : ""}
                  </button>
                );
              })}
              <button
                onClick={() => {
                  setManifestoOpen(true);
                  trackClientEvent("manifesto_open", { language: lang });
                }}
                className="sm:hidden whitespace-nowrap shrink-0 text-[11px] uppercase tracking-[0.16em] pb-1 text-muted border-b border-transparent cursor-pointer"
              >
                {t.nav.manifesto}
              </button>
            </nav>

            {/* Expandable Hairline Search Drawer */}
            <div className={`search-drawer ${searchOpen ? "open" : ""}`}>
              <div className="py-3 rule-t flex items-center gap-3">
                <span className="text-[11px] uppercase tracking-[0.18em] text-muted shrink-0">
                  Index
                </span>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="flex-1 bg-transparent text-sm sm:text-base font-serif text-obsidian placeholder:text-muted/65 focus:outline-none min-w-0"
                />
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="text-[11px] uppercase tracking-[0.16em] text-muted hover:text-obsidian cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {t.close}
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10">
          {/* SECTION 1: EXHIBITION OPENING (WHO WE ARE) */}
          {activeCat === "all" && !searchQuery.trim() && (
            <section className="py-8 sm:py-12 rule-b">
              <div className="hero-prism p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-6 relative z-10 reveal">
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-muted">
                    <span className="whitespace-nowrap">
                      {pickLang(lang, settings.hero_eyebrow_id, settings.hero_eyebrow_en)}
                    </span>
                    <span className="w-8 h-[1.5px] silk-bar rounded-full shrink-0" />
                  </div>

                  <h1 className="font-serif text-[40px] sm:text-[54px] lg:text-[60px] leading-[1.04] tracking-[-0.025em] text-obsidian">
                    {pickLang(lang, settings.hero_title_id, settings.hero_title_en)}{" "}
                    <em className="italic font-normal text-plum">
                      {pickLang(lang, settings.hero_accent_id, settings.hero_accent_en)}
                    </em>
                  </h1>

                  <p className="text-sm sm:text-[15px] text-charcoal max-w-xl leading-[1.75]">
                    {pickLang(lang, settings.hero_desc_id, settings.hero_desc_en)}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 pt-5 rule-t text-[11px] uppercase tracking-[0.16em]">
                    <div className="space-y-1">
                      <div className="text-muted">{t.stats.works}</div>
                      <div className="font-serif text-xl text-obsidian normal-case tracking-normal tabular-nums leading-tight">
                        {initialWorks.length} {t.stats.pieces}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-muted">{t.stats.format}</div>
                      <div className="font-serif text-xl text-obsidian normal-case tracking-normal leading-tight">
                        {t.stats.formatValue}
                      </div>
                    </div>
                    <div className="space-y-1 col-span-2 sm:col-span-1">
                      <div className="text-muted">{t.stats.wings}</div>
                      <div className="font-serif text-xl text-obsidian normal-case tracking-normal leading-tight">
                        {t.stats.wingsValue}
                      </div>
                    </div>
                  </div>

                  {socialLinks.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                      <span className="text-obsidian/50">{t.social.connect}</span>
                      {socialLinks.map((item) => (
                        <a
                          key={item.label}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Large Hero Image: Family Portrait (falls back to Featured Plate) */}
                {settings.family_photo_url ? (
                  <div className="lg:col-span-6 relative z-10 reveal" style={{ animationDelay: "120ms" }}>
                    <article
                      onClick={() => {
                        setManifestoOpen(true);
                        trackClientEvent("manifesto_open", { language: lang });
                      }}
                      className="gallery-piece cursor-pointer"
                    >
                      <div className="plate-frame p-3.5 sm:p-5">
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFECE5] relative">
                          <img
                            src={settings.family_photo_url}
                            alt={t.manifesto.familyCaption}
                            className="w-full h-full object-cover object-center"
                          />
                        </div>
                        <div className="pt-4 flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-muted">
                              {settings.studio_name} · {t.manifesto.title}
                            </div>
                            <p className="font-serif italic text-base sm:text-lg text-obsidian mt-0.5 leading-snug">
                              {t.manifesto.familyCaption}
                            </p>
                          </div>
                          <span className="text-[11px] uppercase tracking-[0.16em] text-obsidian shrink-0 whitespace-nowrap">
                            {t.nav.manifesto} →
                          </span>
                        </div>
                      </div>
                    </article>
                  </div>
                ) : (
                  currentHero && (
                    <div
                      className="lg:col-span-6 relative z-10 reveal"
                      style={{ animationDelay: "120ms" }}
                      onMouseEnter={() => setHeroPaused(true)}
                      onMouseLeave={() => setHeroPaused(false)}
                    >
                      <article
                        onClick={() => openWorkModal(currentHero)}
                        className="gallery-piece cursor-pointer"
                      >
                        <div className="plate-frame p-4 sm:p-5">
                          <div className="aspect-[4/4.1] w-full overflow-hidden bg-[#EFECE5] relative">
                            <WorkVisual
                              key={currentHero.id}
                              coverImageUrl={currentHero.cover_image_url}
                              artPreset={currentHero.art_preset}
                              alt={pickLang(lang, currentHero.title_id, currentHero.title_en)}
                              uid={`hero-${currentHero.id}`}
                            />
                          </div>
                          <div className="pt-4 flex items-end justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-[11px] uppercase tracking-[0.18em] text-muted tabular-nums">
                                No. {currentHero.catalog_no} · {formatBadge(currentHero)}
                              </div>
                              <h2 className="font-serif text-2xl text-obsidian mt-0.5 truncate leading-tight">
                                {pickLang(lang, currentHero.title_id, currentHero.title_en)}
                              </h2>
                            </div>
                            {featuredWorks.length > 1 && (
                              <div className="flex items-center gap-1.5 pb-1.5 shrink-0">
                                {featuredWorks.map((fw, idx) => (
                                  <button
                                    key={fw.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setHeroIdx(idx);
                                    }}
                                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                      idx === heroIdx % featuredWorks.length
                                        ? "w-5 bg-obsidian"
                                        : "w-1.5 bg-obsidian/25 hover:bg-obsidian/50"
                                    }`}
                                    aria-label={`Highlight ${idx + 1}`}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    </div>
                  )
                )}
              </div>
            </section>
          )}

          {/* EDITOR'S CHOICE / HIGHLIGHT SECTION */}
          {activeCat === "all" && !searchQuery.trim() && activeType === "all" && featuredWorks.length > 0 && (
            <section className="py-12 rule-b space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-plum font-medium">
                    <Award className="w-3.5 h-3.5 stroke-[1.8]" />
                    <span>{t.highlight.eyebrow}</span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-obsidian mt-1">
                    {t.highlight.title}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-muted max-w-md">{t.highlight.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {featuredWorks.map((w) => {
                  const note =
                    pickLang(lang, w.highlight_note_id, w.highlight_note_en) ||
                    pickLang(lang, w.description_id, w.description_en);
                  return (
                    <article
                      key={`hl-${w.id}`}
                      onClick={() => openWorkModal(w)}
                      className="plate-frame p-4 sm:p-5 cursor-pointer group flex flex-col sm:flex-row gap-5 hover:border-obsidian/35 transition"
                    >
                      <div className="sm:w-44 shrink-0 aspect-[4/3] sm:aspect-square overflow-hidden bg-[#EFECE5]">
                        <WorkVisual
                          coverImageUrl={w.cover_image_url}
                          artPreset={w.art_preset}
                          alt={pickLang(lang, w.title_id, w.title_en)}
                          uid={`hl-${w.id}`}
                        />
                      </div>
                      <div className="flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: WING_DOTS[w.category] }}
                              />
                              <span className="font-mono">No. {w.catalog_no}</span>
                              <span>·</span>
                              <span>{w.platform_label}</span>
                            </span>
                            <span className="text-plum font-medium">
                              {t.labels.proudness[w.proudness_level]}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-serif text-2xl text-obsidian leading-tight group-hover:text-plum transition">
                              {pickLang(lang, w.title_id, w.title_en)}
                            </h3>
                            <p className="font-serif italic text-sm text-muted">
                              {pickLang(lang, w.subtitle_id, w.subtitle_en)}
                            </p>
                          </div>

                          <p className="text-xs sm:text-[13px] text-charcoal leading-relaxed">
                            {note}
                          </p>
                        </div>

                        <div className="pt-2.5 rule-t flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 bg-paper rule-all text-obsidian">
                              {t.labels.workStage[w.work_stage]}
                            </span>
                            {w.collab_status !== "closed" && (
                              <span className="px-2 py-0.5 bg-plum/10 text-plum font-medium">
                                {t.labels.collab[w.collab_status]}
                              </span>
                            )}
                            {w.last_updated_at && (
                              <span className="font-mono text-muted">
                                {t.lastUpdate}: {formatShortDate(w.last_updated_at, lang)}
                              </span>
                            )}
                          </div>
                          <span className="text-obsidian font-medium inline-flex items-center gap-1">
                            {t.highlight.inspectDetail}
                            <ArrowRight className="w-3 h-3 stroke-[1.8]" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Subtle Medium Filter Strip */}
          <div className="py-5 flex flex-wrap items-center justify-between gap-3 text-[11px] uppercase tracking-[0.18em] text-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span>{t.medium}</span>
              <span className="w-4 h-px bg-obsidian/20" />
              {(
                [
                  { key: "all", label: t.mediumAll },
                  { key: "link", label: t.mediumWeb },
                  { key: "download", label: t.mediumDownload },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  onClick={() => setActiveType(m.key)}
                  className={`whitespace-nowrap cursor-pointer transition-colors ${
                    activeType === m.key
                      ? "text-obsidian font-semibold underline underline-offset-4"
                      : "text-muted hover:text-obsidian"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <span className="tabular-nums font-mono text-[11px]">
              {t.showingOf(filteredWorks.length, initialWorks.length)}
            </span>
          </div>

          {/* EXHIBITION WINGS */}
          <div className="pb-16 space-y-20">
            {activeCat === "saved" ? (
              filteredWorks.length > 0 && (
                <section className="space-y-8 pt-2">
                  <div className="rule-b pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <div className="text-[11px] uppercase tracking-[0.22em] text-muted">
                        {t.wings.saved.roman}
                      </div>
                      <h2 className="font-serif text-3xl sm:text-4xl text-obsidian mt-1">
                        {t.wings.saved.title}
                      </h2>
                    </div>
                    <p className="text-xs sm:text-sm text-muted max-w-xs">{t.wings.saved.note}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                    {filteredWorks.map((w, i) => (
                      <GalleryPlateCard
                        key={w.id}
                        work={w}
                        lang={lang}
                        isSaved={savedSlugs.includes(w.slug)}
                        isWide={false}
                        delayMs={i * 55}
                        formatText={formatBadge(w)}
                        saveLabel={savedSlugs.includes(w.slug) ? t.saved : t.save}
                        inspectLabel={t.inspect}
                        onOpen={() => openWorkModal(w)}
                        onToggleSave={() => toggleSave(w)}
                      />
                    ))}
                  </div>
                </section>
              )
            ) : (
              wings.map((wing) => {
                if (activeCat !== "all" && activeCat !== wing.key) return null;
                const items = filteredWorks.filter((w) => w.category === wing.key);
                if (items.length === 0) return null;
                const wCopy = t.wings[wing.key];

                return (
                  <section key={wing.key} className="space-y-8">
                    <div className="rule-b pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-muted">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: WING_DOTS[wing.key] }}
                          />
                          <span>{wCopy.roman}</span>
                        </div>
                        <h2 className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-obsidian mt-1">
                          {wCopy.title}
                        </h2>
                      </div>
                      <div className="flex items-end justify-between sm:justify-end gap-6">
                        <p className="text-xs sm:text-sm text-muted max-w-xs">{wCopy.note}</p>
                        {activeCat === "all" && (
                          <button
                            onClick={() => handleCatChange(wing.key)}
                            className="whitespace-nowrap shrink-0 text-[11px] uppercase tracking-[0.16em] text-obsidian border-b border-obsidian/35 pb-0.5 hover:opacity-60 transition cursor-pointer"
                          >
                            {t.enterWing}
                          </button>
                        )}
                      </div>
                    </div>

                    {wing.mode === "index" ? (
                      <div className="rule-t">
                        {items.map((w, idx) => (
                          <article
                            key={w.id}
                            onClick={() => openWorkModal(w)}
                            className="index-row reveal rule-b py-6 px-2 sm:px-4 cursor-pointer grid grid-cols-12 gap-4 items-center"
                            style={{ animationDelay: `${idx * 50}ms` }}
                          >
                            <div className="col-span-2 sm:col-span-1 text-[11px] uppercase tracking-[0.16em] text-muted font-mono tabular-nums">
                              {w.catalog_no}
                            </div>
                            <div className="col-span-3 sm:col-span-2">
                              <div className="aspect-square max-w-[78px] bg-paper p-1.5 rule-all overflow-hidden">
                                <WorkVisual
                                  coverImageUrl={w.cover_image_url}
                                  artPreset={w.art_preset}
                                  alt={pickLang(lang, w.title_id, w.title_en)}
                                  uid={`idx-${w.id}`}
                                />
                              </div>
                            </div>
                            <div className="col-span-7 sm:col-span-5 space-y-1 min-w-0">
                              <h3 className="font-serif text-xl sm:text-2xl text-obsidian leading-tight truncate">
                                {pickLang(lang, w.title_id, w.title_en)}
                              </h3>
                              <p className="text-xs sm:text-sm text-charcoal line-clamp-1">
                                {pickLang(lang, w.tagline_id, w.tagline_en)}
                              </p>
                            </div>
                            <div className="hidden sm:block sm:col-span-2 text-[11px] uppercase tracking-[0.14em] text-muted">
                              <div className="whitespace-nowrap">{formatBadge(w)}</div>
                              {w.last_updated_at && (
                                <div className="font-mono text-[10px] mt-0.5">
                                  {t.lastUpdate}: {formatShortDate(w.last_updated_at, lang)}
                                </div>
                              )}
                            </div>
                            <div className="hidden sm:flex sm:col-span-2 items-center justify-end gap-4 text-[11px] uppercase tracking-[0.15em]">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSave(w);
                                }}
                                className="text-muted hover:text-obsidian cursor-pointer whitespace-nowrap"
                              >
                                {savedSlugs.includes(w.slug) ? t.saved : t.save}
                              </button>
                              <ArrowRight className="index-arrow w-4 h-4 text-obsidian stroke-[1.6]" />
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                        {items.map((w, idx) => (
                          <GalleryPlateCard
                            key={w.id}
                            work={w}
                            lang={lang}
                            isSaved={savedSlugs.includes(w.slug)}
                            isWide={activeCat === "all" && !searchQuery.trim() && idx === 0 && items.length % 3 === 2}
                            delayMs={idx * 65}
                            formatText={formatBadge(w)}
                            saveLabel={savedSlugs.includes(w.slug) ? t.saved : t.save}
                            inspectLabel={t.inspect}
                            onOpen={() => openWorkModal(w)}
                            onToggleSave={() => toggleSave(w)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })
            )}

            {/* Empty State */}
            {filteredWorks.length === 0 && (
              <div className="py-24 text-center space-y-4 rule-t rule-b my-6">
                <p className="font-serif text-2xl sm:text-3xl italic text-obsidian">
                  {t.emptyTitle}
                </p>
                <p className="text-xs sm:text-sm text-muted">
                  {activeCat === "saved" ? t.emptySavedHint : t.emptyHint}
                </p>
                <button
                  onClick={handleReset}
                  className="mt-2 px-6 py-2.5 bg-obsidian text-ivory text-[11px] uppercase tracking-[0.18em] hover:bg-charcoal transition cursor-pointer"
                >
                  {t.viewAll}
                </button>
              </div>
            )}
          </div>

          {/* GALLERY COLOPHON FOOTER */}
          <footer className="py-10 rule-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
            <div className="space-y-1">
              <div className="font-serif text-lg text-obsidian">
                {settings.studio_name} — {settings.domain}
              </div>
              <p>{t.footer.tagline}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] uppercase tracking-[0.16em]">
              <button
                onClick={() => handleCopyText(settings.contact_email, t.copiedEmail)}
                className="hover:text-obsidian transition cursor-pointer"
              >
                {settings.contact_email}
              </button>
              {socialLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                </a>
              ))}
              <button
                onClick={() => setManifestoOpen(true)}
                className="hover:text-obsidian transition cursor-pointer"
              >
                {t.nav.manifesto}
              </button>
              <Link href="/admin" className="hover:text-obsidian transition">
                {t.nav.studio}
              </Link>
            </div>
          </footer>
        </main>
      </div>

      {/* MONOGRAPH DETAIL MODAL */}
      {selectedWork && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-obsidian/55 backdrop-blur-sm p-0 sm:p-6"
          onClick={closeWorkModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-work-title"
        >
          <div
            className="bg-ivory border border-obsidian/15 w-full sm:max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl reveal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="sticky top-0 z-20 bg-ivory/95 backdrop-blur-md px-5 sm:px-8 py-4 rule-b flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] text-muted">
                <span className="font-mono tabular-nums">No. {selectedWork.catalog_no}</span>
                <span>·</span>
                <span>{selectedWork.category}</span>
              </div>
              <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.16em]">
                <button
                  onClick={() => toggleSave(selectedWork)}
                  className="text-obsidian hover:opacity-60 transition cursor-pointer"
                >
                  {savedSlugs.includes(selectedWork.slug) ? t.saved : t.save}
                </button>
                <button
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/?work=${selectedWork.slug}`;
                    handleCopyText(shareUrl, t.copiedLink);
                    trackClientEvent("work_share", {
                      work_id: selectedWork.id,
                      work_slug: selectedWork.slug,
                      work_title: pickLang(lang, selectedWork.title_id, selectedWork.title_en),
                      language: lang,
                    });
                  }}
                  className="text-obsidian hover:opacity-60 transition cursor-pointer"
                >
                  {t.share}
                </button>
                <button
                  onClick={closeWorkModal}
                  className="w-8 h-8 flex items-center justify-center text-obsidian hover:bg-obsidian/5 transition cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4 stroke-[1.8]" />
                </button>
              </div>
            </div>

            {/* Two-column Monograph Spread */}
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 p-6 sm:p-8 bg-[#EFECE5]/75 flex flex-col justify-between gap-4 md:border-r md:border-obsidian/10">
                <div className="bg-paper p-3.5 rule-all shadow-sm">
                  <div className="aspect-square w-full overflow-hidden bg-[#EFECE5]">
                    <WorkVisual
                      coverImageUrl={modalSlides[activeSlide]?.coverImageUrl}
                      artPreset={selectedWork.art_preset}
                      alt={pickLang(lang, selectedWork.title_id, selectedWork.title_en)}
                      uid={`modal-${selectedWork.id}-${activeSlide}`}
                    />
                  </div>
                </div>
                {modalSlides.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {modalSlides.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveSlide(idx)}
                        className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] transition cursor-pointer ${
                          activeSlide === idx
                            ? "bg-obsidian text-ivory"
                            : "bg-paper text-muted rule-all hover:text-obsidian"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <h2
                    id="modal-work-title"
                    className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] leading-[1.08] text-obsidian"
                  >
                    {pickLang(lang, selectedWork.title_id, selectedWork.title_en)}
                  </h2>
                  <p className="font-serif italic text-lg text-plum">
                    {pickLang(lang, selectedWork.subtitle_id, selectedWork.subtitle_en)}
                  </p>
                  <p className="text-sm text-charcoal leading-[1.75] pt-1">
                    {pickLang(lang, selectedWork.description_id, selectedWork.description_en)}
                  </p>

                  {pickLang(lang, selectedWork.highlight_note_id, selectedWork.highlight_note_en) && (
                    <div className="p-3.5 bg-paper rule-all space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-plum font-medium">
                        <Award className="w-3 h-3 stroke-[1.8]" />
                        <span>{t.modal.highlightNote}</span>
                      </div>
                      <p className="text-xs text-charcoal leading-relaxed">
                        {pickLang(lang, selectedWork.highlight_note_id, selectedWork.highlight_note_en)}
                      </p>
                    </div>
                  )}

                  <dl className="pt-4 text-xs divide-y divide-obsidian/10 rule-t rule-b">
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.creator}</dt>
                      <dd className="font-medium text-obsidian">{selectedWork.creator}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.format}</dt>
                      <dd className="font-medium text-obsidian">{formatBadge(selectedWork)}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.edition}</dt>
                      <dd className="font-mono text-obsidian tabular-nums">{selectedWork.version}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.workStage}</dt>
                      <dd className="font-medium text-obsidian">
                        {t.labels.workStage[selectedWork.work_stage]}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.proudness}</dt>
                      <dd className="font-medium text-plum">
                        {t.labels.proudness[selectedWork.proudness_level]}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.collab}</dt>
                      <dd className="font-medium text-obsidian">
                        {t.labels.collab[selectedWork.collab_status]}
                      </dd>
                    </div>
                    {selectedWork.last_updated_at && (
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="uppercase tracking-[0.14em] text-muted">{t.modal.lastUpdate}</dt>
                        <dd className="font-mono text-obsidian tabular-nums">
                          {formatShortDate(selectedWork.last_updated_at, lang)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {selectedWork.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedWork.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] uppercase tracking-[0.13em] px-2.5 py-1 rule-all text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {selectedWork.changelog && selectedWork.changelog.length > 0 && (
                    <div className="pt-3 rule-t space-y-2.5">
                      <div className="text-[10px] uppercase tracking-[0.18em] text-muted">
                        {t.modal.changelog}
                      </div>
                      <ul className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                        {selectedWork.changelog.map((entry, idx) => (
                          <li key={idx} className="text-xs space-y-0.5 pl-3 border-l border-obsidian/20">
                            <div className="flex items-center gap-2 font-mono text-[11px] text-obsidian">
                              <span className="font-semibold">{entry.version}</span>
                              {entry.date && (
                                <span className="text-muted">· {formatShortDate(entry.date, lang)}</span>
                              )}
                            </div>
                            <p className="text-charcoal leading-relaxed">
                              {pickLang(lang, entry.summary_id, entry.summary_en)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <a
                  href={selectedWork.url || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackClientEvent(
                      selectedWork.delivery_type === "download" ? "work_download" : "work_open",
                      {
                        work_id: selectedWork.id,
                        work_slug: selectedWork.slug,
                        work_title: pickLang(lang, selectedWork.title_id, selectedWork.title_en),
                        language: lang,
                        metadata: {
                          delivery_type: selectedWork.delivery_type,
                          file_size: selectedWork.file_size,
                        },
                        useBeacon: true,
                      }
                    );
                  }}
                  className="w-full py-3.5 px-6 bg-obsidian hover:bg-charcoal text-ivory text-[11px] uppercase tracking-[0.2em] font-medium flex items-center justify-between transition"
                >
                  <span>
                    {pickLang(lang, selectedWork.cta_label_id, selectedWork.cta_label_en) ||
                      (selectedWork.delivery_type === "download"
                        ? t.mediumDownload
                        : t.mediumWeb)}
                    {selectedWork.delivery_type === "download" && selectedWork.file_size
                      ? ` (${selectedWork.file_size})`
                      : ""}
                  </span>
                  <ArrowUpRight className="w-4 h-4 stroke-[1.7]" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANIFESTO MODAL */}
      {manifestoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-obsidian/55 backdrop-blur-sm p-0 sm:p-6"
          onClick={() => setManifestoOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-ivory border border-obsidian/15 w-full sm:max-w-xl p-7 sm:p-10 space-y-6 shadow-2xl reveal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-muted">
                  {t.manifesto.eyebrow}
                </span>
                <h2 className="font-serif text-3xl text-obsidian mt-1">{t.manifesto.title}</h2>
              </div>
              <button
                onClick={() => setManifestoOpen(false)}
                className="w-8 h-8 flex items-center justify-center text-obsidian hover:bg-obsidian/5 cursor-pointer"
                aria-label="Close manifesto"
              >
                <X className="w-4 h-4 stroke-[1.8]" />
              </button>
            </div>

            {settings.family_photo_url && (
              <figure className="space-y-2">
                <div className="aspect-[16/8] w-full overflow-hidden bg-[#EFECE5] border border-obsidian/15">
                  <img
                    src={settings.family_photo_url}
                    alt={t.manifesto.familyCaption}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <figcaption className="text-[11px] italic font-serif text-muted text-right">
                  {t.manifesto.familyCaption}
                </figcaption>
              </figure>
            )}

            <blockquote className="font-serif text-xl leading-[1.55] text-obsidian">
              <em className="italic">
                “{pickLang(lang, settings.manifesto_quote_id, settings.manifesto_quote_en)}”
              </em>
            </blockquote>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 rule-t rule-b text-sm">
              <div className="space-y-1.5">
                <div className="text-[11px] uppercase tracking-[0.18em] text-muted">
                  {settings.creator_one_name}
                </div>
                <p className="text-charcoal leading-relaxed">
                  {pickLang(lang, settings.creator_one_bio_id, settings.creator_one_bio_en)}
                </p>
                {(settings.creator_one_instagram_url || settings.creator_one_linkedin_url) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                    {settings.creator_one_instagram_url && (
                      <a
                        href={settings.creator_one_instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                      >
                        <span>Instagram</span>
                        <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                      </a>
                    )}
                    {settings.creator_one_linkedin_url && (
                      <a
                        href={settings.creator_one_linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                      >
                        <span>LinkedIn</span>
                        <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                      </a>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] uppercase tracking-[0.18em] text-muted">
                  {settings.creator_two_name}
                </div>
                <p className="text-charcoal leading-relaxed">
                  {pickLang(lang, settings.creator_two_bio_id, settings.creator_two_bio_en)}
                </p>
                {(settings.creator_two_instagram_url || settings.creator_two_linkedin_url) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                    {settings.creator_two_instagram_url && (
                      <a
                        href={settings.creator_two_instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                      >
                        <span>Instagram</span>
                        <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                      </a>
                    )}
                    {settings.creator_two_linkedin_url && (
                      <a
                        href={settings.creator_two_linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                      >
                        <span>LinkedIn</span>
                        <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-muted">{t.manifesto.contactLabel}</span>
                <button
                  onClick={() => handleCopyText(settings.contact_email, t.copiedEmail)}
                  className="font-serif text-lg text-obsidian border-b border-obsidian/40 hover:opacity-65 transition cursor-pointer"
                >
                  {settings.contact_email}
                </button>
              </div>
              {(settings.studio_instagram_url || settings.studio_github_url) && (
                <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                  {settings.studio_instagram_url && (
                    <a
                      href={settings.studio_instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                    >
                      <span>IG @learnersfam</span>
                      <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                    </a>
                  )}
                  {settings.studio_github_url && (
                    <a
                      href={settings.studio_github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 hover:text-obsidian transition"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight className="w-3 h-3 stroke-[1.7]" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Minimalist Gallery Toast */}
      {toastMsg && (
        <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 bg-obsidian text-ivory text-[11px] uppercase tracking-[0.18em] shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

function GalleryPlateCard({
  work,
  lang,
  isSaved,
  isWide,
  delayMs,
  formatText,
  saveLabel,
  inspectLabel,
  onOpen,
  onToggleSave,
}: {
  work: Work;
  lang: Language;
  isSaved: boolean;
  isWide: boolean;
  delayMs: number;
  formatText: string;
  saveLabel: string;
  inspectLabel: string;
  onOpen: () => void;
  onToggleSave: () => void;
}) {
  return (
    <article
      onClick={onOpen}
      className={`gallery-piece reveal cursor-pointer flex flex-col ${isWide ? "md:col-span-2" : ""}`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="plate-frame p-3.5 sm:p-4 flex-1 flex flex-col">
        <div className={`${isWide ? "aspect-[16/10]" : "aspect-[4/4.1]"} w-full overflow-hidden bg-[#EFECE5]`}>
          <WorkVisual
            coverImageUrl={work.cover_image_url}
            artPreset={work.art_preset}
            alt={pickLang(lang, work.title_id, work.title_en)}
            uid={`card-${work.id}`}
          />
        </div>
        <div className="pt-4 flex flex-col justify-between flex-1 gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-muted">
              <span className="font-mono tabular-nums">No. {work.catalog_no}</span>
              <span className="truncate">{formatText}</span>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl tracking-[-0.015em] text-obsidian mt-1.5 leading-snug">
              {pickLang(lang, work.title_id, work.title_en)}
            </h3>
            <p className="font-serif italic text-sm text-muted mt-0.5">
              {pickLang(lang, work.subtitle_id, work.subtitle_en)}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[10px] uppercase tracking-[0.12em]">
              <span className="px-2 py-0.5 bg-paper rule-all text-charcoal">
                {UI_COPY[lang].labels.workStage[work.work_stage]}
              </span>
              {work.collab_status !== "closed" && (
                <span className="px-2 py-0.5 bg-plum/10 text-plum font-medium">
                  {UI_COPY[lang].labels.collab[work.collab_status]}
                </span>
              )}
              {work.last_updated_at && (
                <span className="font-mono text-muted ml-auto">
                  {UI_COPY[lang].lastUpdate}: {formatShortDate(work.last_updated_at, lang)}
                </span>
              )}
            </div>
          </div>
          <div className="pt-3 rule-t flex items-center justify-between gap-3 text-[11px] uppercase tracking-[0.15em]">
            <span className="text-muted truncate">{work.creator}</span>
            <div className="flex items-center gap-4 shrink-0">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave();
                }}
                className={`transition cursor-pointer whitespace-nowrap ${
                  isSaved ? "text-plum font-semibold" : "text-muted hover:text-obsidian"
                }`}
              >
                {saveLabel}
              </button>
              <span className="text-obsidian whitespace-nowrap">{inspectLabel}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
