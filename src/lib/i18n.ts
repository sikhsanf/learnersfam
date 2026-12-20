import type { Language } from "@/types";

export function pickLang(lang: Language, idVal?: string | null, enVal?: string | null): string {
  const primary = lang === "id" ? idVal : enVal;
  const fallback = lang === "id" ? enVal : idVal;
  return (primary && primary.trim()) || (fallback && fallback.trim()) || "";
}

const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatShortDate(dateStr?: string | null, lang: Language = "id"): string {
  if (!dateStr) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!m) return dateStr;
  const year = m[1];
  const monthIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
  const day = parseInt(m[3], 10);
  const month = (lang === "id" ? MONTHS_ID : MONTHS_EN)[monthIdx];
  return lang === "id" ? `${day} ${month} ${year}` : `${month} ${day}, ${year}`;
}

export const UI_COPY = {
  id: {
    archiveLabel: "Archive",
    nav: {
      all: "Semua",
      education: "Education",
      tools: "Tools",
      games: "Game",
      saved: "Favorit",
      manifesto: "Manifesto",
      studio: "Studio",
    },
    searchPlaceholder: "Cari judul karya, tema, atau medium...",
    close: "Tutup",
    medium: "Medium",
    mediumAll: "Semua",
    mediumWeb: "Web Link",
    mediumDownload: "Download",
    stats: {
      works: "Karya Terkurasi",
      pieces: "Karya",
      wings: "Kategori Utama",
      wingsValue: "Education · Tools · Game",
      format: "Format",
      formatValue: "Web PWA & Buku",
    },
    showingOf: (shown: number, total: number) => `${shown} dari ${total} karya`,
    wings: {
      education: {
        roman: "Wing I",
        title: "Education",
        note: "Buku edukasi STEM & game belajar interaktif buat tumbuh bareng di rumah.",
      },
      tools: {
        roman: "Wing II",
        title: "Tools & Lab",
        note: "Aplikasi kebugaran harian & eksperimen AI kamera langsung di browser.",
      },
      games: {
        roman: "Wing III",
        title: "Play & Games",
        note: "Game 3D voxel, diorama & balapan kasual buat main bareng keluarga.",
      },
      saved: {
        roman: "Ruang Personal",
        title: "Koleksi Favorit",
        note: "Karya pilihan yang kamu simpan di browser ini.",
      },
    },
    enterWing: "Lihat Semua →",
    save: "Simpan",
    saved: "Tersimpan",
    inspect: "Lihat →",
    emptyTitle: "Belum ada karya yang cocok.",
    emptyHint: "Coba ubah filter atau kata kunci pencarian kamu.",
    emptySavedHint: "Klik tombol Simpan di karya mana pun buat ngumpulinnya di sini.",
    viewAll: "Lihat Semua Karya",
    share: "Share",
    copiedLink: "Link karya berhasil disalin",
    copiedEmail: "Email disalin",
    savedToast: "Disimpan ke Favorit",
    removedToast: "Dihapus dari Favorit",
    modal: {
      creator: "Creator",
      format: "Format",
      edition: "Versi",
      webEdition: "Web Link",
      downloadEdition: "File Download",
      aboutWork: "Tentang Karya",
      highlightNote: "Catatan Kurator",
      workStage: "Status Karya",
      proudness: "Tingkat Kebanggaan",
      collab: "Kolaborasi",
      lastUpdate: "Pembaruan Terakhir",
      changelog: "Riwayat Perubahan",
      defaultPlate: "Cover",
      plateLabel: (n: number) => `Preview ${n}`,
    },
    lastUpdate: "Update",
    highlight: {
      eyebrow: "Editor's Choice",
      title: "Karya Pilihan & Sorotan",
      subtitle: "Kurasi karya unggulan lengkap dengan cerita di balik pembuatannya.",
      curatorNote: "Kenapa karya ini spesial",
      inspectDetail: "Baca Detail",
    },
    labels: {
      workStage: {
        early_progress: "Tahap Awal",
        finished_iterating: "Rilis & Terus Dikembangkan",
        on_hold: "Dijeda",
        completed: "Selesai",
      },
      proudness: {
        very_proud: "Sangat Bangga",
        steady: "Biasa Saja",
        less_proud: "Kurang Puas",
      },
      collab: {
        open_dev: "Terbuka: Kolaborasi Dev",
        open_event: "Terbuka: Event & Aktivitas",
        closed: "Kolaborasi Ditutup",
      },
    },
    manifesto: {
      eyebrow: "Catatan Kuratorial",
      title: "Tentang LearnersFam",
      contactLabel: "Diskusi & kolaborasi",
      familyCaption: "Ikhsan, Catherine & anak-anak — membangun karya kecil bersama di rumah.",
    },
    social: { connect: "Terhubung" },
    footer: {
      tagline: "Studio independen milik Ikhsan & Catherine. Est. 2026.",
    },
  },
  en: {
    archiveLabel: "Archive",
    nav: {
      all: "All",
      education: "Education",
      tools: "Tools",
      games: "Play",
      saved: "Saved",
      manifesto: "Manifesto",
      studio: "Studio",
    },
    searchPlaceholder: "Search works, themes, or mediums...",
    close: "Close",
    medium: "Medium",
    mediumAll: "All",
    mediumWeb: "Web Edition",
    mediumDownload: "Downloadable",
    stats: {
      works: "Curated Works",
      pieces: "Pieces",
      wings: "Exhibition Wings",
      wingsValue: "Education · Tools · Play",
      format: "Medium",
      formatValue: "Web PWAs & Book",
    },
    showingOf: (shown: number, total: number) => `${shown} of ${total} works`,
    wings: {
      education: {
        roman: "Wing I",
        title: "Education",
        note: "Published STEM book & interactive learning games crafted to grow together.",
      },
      tools: {
        roman: "Wing II",
        title: "Tools & Lab",
        note: "Everyday wellness tools and browser-based computer vision experiments.",
      },
      games: {
        roman: "Wing III",
        title: "Play & Games",
        note: "3D voxel adventures, dioramas & casual games built for family play.",
      },
      saved: {
        roman: "Personal Room",
        title: "Saved Collection",
        note: "Curated pieces bookmarked in this browser.",
      },
    },
    enterWing: "Enter Wing →",
    save: "Save",
    saved: "Saved",
    inspect: "Inspect →",
    emptyTitle: "No works match this filter.",
    emptyHint: "Adjust your search terms or return to the full collection.",
    emptySavedHint: "Select Save on any piece to curate your personal room here.",
    viewAll: "View All Works",
    share: "Share",
    copiedLink: "Archive link copied",
    copiedEmail: "Email address copied",
    savedToast: "Saved to your collection",
    removedToast: "Removed from saved collection",
    modal: {
      creator: "Creator",
      format: "Medium",
      edition: "Edition",
      webEdition: "Web Edition",
      downloadEdition: "Downloadable File",
      aboutWork: "Curatorial Note",
      highlightNote: "Editor's Highlight",
      workStage: "Work Status",
      proudness: "Proudness",
      collab: "Collaboration",
      lastUpdate: "Last Updated",
      changelog: "Changelog",
      defaultPlate: "Plate 01",
      plateLabel: (n: number) => `View ${n}`,
    },
    lastUpdate: "Updated",
    highlight: {
      eyebrow: "Editor's Choice",
      title: "Featured Highlights",
      subtitle: "Handpicked works with deeper notes on why we built them and what makes them special.",
      curatorNote: "Why it stands out",
      inspectDetail: "Read More",
    },
    labels: {
      workStage: {
        early_progress: "In Early Progress",
        finished_iterating: "Finished & Iterating",
        on_hold: "On Hold",
        completed: "Completed",
      },
      proudness: {
        very_proud: "Very Proud",
        steady: "Satisfied",
        less_proud: "Needs Polish",
      },
      collab: {
        open_dev: "Open for Development",
        open_event: "Open for Events & Activities",
        closed: "Collaboration Closed",
      },
    },
    manifesto: {
      eyebrow: "Curatorial Note",
      title: "About LearnersFam",
      contactLabel: "Correspondence & collaboration",
      familyCaption: "Ikhsan, Catherine & the kids — building small curiosities together at home.",
    },
    social: { connect: "Connect" },
    footer: {
      tagline: "Independent studio of Ikhsan & Catherine. Est. 2026.",
    },
  },
} as const;
