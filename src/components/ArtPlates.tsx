"use client";

import type { ArtPreset } from "@/types";

export const ART_PRESET_OPTIONS: { value: ArtPreset; label: string }[] = [
  { value: "iqra", label: "Emerald Arch" },
  { value: "math", label: "Indigo Geometry" },
  { value: "flashcards", label: "Amber Deck" },
  { value: "tajwid", label: "Teal Ribbons" },
  { value: "notakilat", label: "Violet Press" },
  { value: "meal", label: "Botanical Dial" },
  { value: "qr", label: "Plum Matrix" },
  { value: "tebak", label: "Crimson Sun" },
  { value: "hopper", label: "Terracotta Arc" },
  { value: "memory", label: "Lavender Grid" },
  { value: "aurora", label: "Silk Aurora" },
  { value: "prism", label: "Prism Horizon" },
];

export function ArtPlate({
  preset,
  uid = "p",
  className = "",
}: {
  preset: ArtPreset;
  uid?: string;
  className?: string;
}) {
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, "");
  const cls = `w-full h-full block object-cover plate-artwork ${className}`;

  switch (preset) {
    case "iqra":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`iqra-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F766E" />
              <stop offset="56%" stopColor="#2A9D8F" />
              <stop offset="100%" stopColor="#A7F3D0" />
            </linearGradient>
            <radialGradient id={`iqra-sun-${safeId}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#E76F51" />
            </radialGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#iqra-bg-${safeId})`} />
          <circle cx="200" cy="200" r="142" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.2" />
          <path d="M90 315 C110 155, 290 155, 310 315 Z" fill="#112A26" opacity="0.9" />
          <path d="M135 315 C150 205, 250 205, 265 315 Z" fill="#FBF3E4" />
          <g className="art-float">
            <circle cx="200" cy="112" r="30" fill={`url(#iqra-sun-${safeId})`} />
          </g>
          <path
            d="M200 184 L208 202 L226 204 L212 217 L216 235 L200 225 L184 235 L188 217 L174 204 L192 202 Z"
            fill="#E9C46A"
          />
          <line x1="60" y1="315" x2="340" y2="315" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.5" />
        </svg>
      );

    case "math":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`math-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EEF2FF" />
              <stop offset="100%" stopColor="#C7D2FE" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#math-bg-${safeId})`} />
          <g stroke="#312E81" strokeOpacity="0.12" strokeWidth="1">
            <line x1="100" y1="0" x2="100" y2="400" />
            <line x1="200" y1="0" x2="200" y2="400" />
            <line x1="300" y1="0" x2="300" y2="400" />
            <line x1="0" y1="100" x2="400" y2="100" />
            <line x1="0" y1="200" x2="400" y2="200" />
            <line x1="0" y1="300" x2="400" y2="300" />
          </g>
          <circle cx="152" cy="152" r="80" fill="#3730A3" opacity="0.92" />
          <rect x="172" y="172" width="146" height="146" fill="#F4A261" opacity="0.88" />
          <circle cx="245" cy="245" r="44" fill="#FAF7F2" />
          <g className="art-spin" style={{ transformOrigin: "200px 200px" }}>
            <line x1="200" y1="68" x2="200" y2="332" stroke="#1E1B4B" strokeWidth="1.2" opacity="0.3" />
            <line x1="68" y1="200" x2="332" y2="200" stroke="#1E1B4B" strokeWidth="1.2" opacity="0.3" />
          </g>
          <circle cx="152" cy="152" r="16" fill="#FDE68A" />
        </svg>
      );

    case "flashcards":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`fc-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FBCFE8" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#fc-bg-${safeId})`} />
          <g transform="rotate(-11 190 210)">
            <rect x="95" y="90" width="160" height="215" fill="#D97706" opacity="0.9" />
          </g>
          <g transform="rotate(6 220 205)">
            <rect x="132" y="88" width="168" height="224" fill="#FCFBF8" stroke="#161513" strokeOpacity="0.08" />
            <circle cx="216" cy="176" r="44" fill="#BE185D" opacity="0.88" />
            <rect x="164" y="246" width="104" height="3.5" fill="#161513" opacity="0.6" />
            <rect x="182" y="260" width="68" height="2.5" fill="#D97706" opacity="0.5" />
          </g>
          <circle cx="96" cy="316" r="24" fill="#0F766E" opacity="0.9" className="art-float" />
        </svg>
      );

    case "tajwid":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`tj-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#CCFBF1" />
              <stop offset="100%" stopColor="#BFDBFE" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#tj-bg-${safeId})`} />
          <path d="M76 286 Q200 50 324 286" fill="none" stroke="#0F766E" strokeWidth="30" opacity="0.9" />
          <path d="M114 286 Q200 116 286 286" fill="none" stroke="#E76F51" strokeWidth="19" opacity="0.9" />
          <path d="M150 286 Q200 185 250 286" fill="none" stroke="#FDE68A" strokeWidth="13" />
          <circle cx="200" cy="300" r="15" fill="#1E3A8A" />
          <line x1="64" y1="334" x2="336" y2="334" stroke="#0F766E" strokeWidth="1.2" opacity="0.3" />
        </svg>
      );

    case "notakilat":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`nk-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4338CA" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#nk-bg-${safeId})`} />
          <rect x="112" y="64" width="176" height="272" fill="#FCFBF8" />
          <rect x="142" y="102" width="76" height="10" fill="#312E81" />
          <line x1="142" y1="146" x2="258" y2="146" stroke="#312E81" strokeWidth="2" opacity="0.35" />
          <line x1="142" y1="176" x2="232" y2="176" stroke="#312E81" strokeWidth="2" opacity="0.22" />
          <line x1="142" y1="206" x2="250" y2="206" stroke="#312E81" strokeWidth="2" opacity="0.22" />
          <circle cx="240" cy="276" r="24" fill="#E87A90" />
          <rect x="142" y="270" width="54" height="12" fill="#C7D2FE" />
        </svg>
      );

    case "meal":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`ml-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D1FAE5" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#ml-bg-${safeId})`} />
          <circle cx="200" cy="200" r="118" fill="#FCFBF8" />
          <path d="M200 200 L200 82 A118 118 0 0 1 302 259 Z" fill="#059669" opacity="0.9" />
          <path d="M200 200 L302 259 A118 118 0 0 1 112 278 Z" fill="#F59E0B" opacity="0.9" />
          <circle cx="200" cy="200" r="38" fill="#FCFBF8" />
          <circle cx="200" cy="200" r="12" fill="#BE185D" />
        </svg>
      );

    case "qr":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`qr-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EDE9FE" />
              <stop offset="100%" stopColor="#FCE7F3" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#qr-bg-${safeId})`} />
          <rect x="92" y="92" width="90" height="90" fill="none" stroke="#4C1D95" strokeWidth="14" />
          <rect x="122" y="122" width="30" height="30" fill="#4C1D95" />
          <rect x="218" y="92" width="90" height="90" fill="none" stroke="#4C1D95" strokeWidth="14" />
          <rect x="248" y="122" width="30" height="30" fill="#DB2777" />
          <rect x="92" y="218" width="90" height="90" fill="none" stroke="#4C1D95" strokeWidth="14" />
          <rect x="122" y="248" width="30" height="30" fill="#4C1D95" />
          <rect x="218" y="218" width="38" height="38" fill="#4C1D95" />
          <rect x="270" y="270" width="38" height="38" fill="#DB2777" />
          <rect x="270" y="218" width="38" height="22" fill="#F59E0B" />
        </svg>
      );

    case "tebak":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`tb-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BE123C" />
              <stop offset="52%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#FDBA74" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#tb-bg-${safeId})`} />
          <circle cx="155" cy="185" r="78" fill="#4C0519" opacity="0.62" />
          <circle cx="248" cy="218" r="84" fill="#FFFBEB" opacity="0.95" />
          <g className="art-float">
            <path d="M204 114 L250 164 L204 214 L158 164 Z" fill="#FBBF24" />
          </g>
          <circle cx="248" cy="218" r="15" fill="#BE123C" />
        </svg>
      );

    case "hopper":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`hp-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FDBA74" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#hp-bg-${safeId})`} />
          <rect x="52" y="278" width="110" height="48" fill="#1E1B4B" />
          <rect x="176" y="232" width="102" height="94" fill="#EA580C" />
          <rect x="292" y="180" width="60" height="146" fill="#0D9488" />
          <g className="art-float">
            <circle cx="164" cy="148" r="34" fill="#BE185D" />
            <circle cx="176" cy="138" r="7" fill="#FEF3C7" />
          </g>
          <path
            d="M88 260 Q140 120 226 218"
            fill="none"
            stroke="#1E1B4B"
            strokeWidth="1.6"
            strokeDasharray="4 6"
            opacity="0.45"
          />
        </svg>
      );

    case "memory":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`mm-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DDD6FE" />
              <stop offset="100%" stopColor="#FBCFE8" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#mm-bg-${safeId})`} />
          <rect x="86" y="88" width="104" height="104" fill="#5B21B6" opacity="0.92" />
          <rect x="210" y="88" width="104" height="104" fill="#FCFBF8" />
          <rect x="86" y="212" width="104" height="104" fill="#FCFBF8" />
          <rect x="210" y="212" width="104" height="104" fill="#DB2777" opacity="0.92" />
          <circle cx="262" cy="140" r="28" fill="#5B21B6" />
          <circle cx="138" cy="264" r="28" fill="#DB2777" />
          <circle cx="138" cy="140" r="16" fill="#FDE68A" />
          <circle cx="262" cy="264" r="16" fill="#FDE68A" />
        </svg>
      );

    case "prism":
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`pr-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#312E81" />
              <stop offset="50%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#pr-bg-${safeId})`} />
          <polygon points="200,72 326,294 74,294" fill="#FAF7F2" opacity="0.92" />
          <polygon points="200,130 278,270 122,270" fill="#F59E0B" opacity="0.78" />
          <circle cx="200" cy="222" r="26" fill="#0F766E" />
        </svg>
      );

    case "aurora":
    default:
      return (
        <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={cls} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={`au-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EDE9FE" />
              <stop offset="50%" stopColor="#FFE4E6" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
          </defs>
          <rect width="400" height="400" fill={`url(#au-bg-${safeId})`} />
          <circle cx="150" cy="180" r="102" fill="#4338CA" opacity="0.75" className="art-float" />
          <circle cx="252" cy="212" r="98" fill="#E11D48" opacity="0.62" />
          <circle cx="200" cy="264" r="64" fill="#F59E0B" opacity="0.78" />
          <circle cx="200" cy="200" r="32" fill="#FAF7F2" />
        </svg>
      );
  }
}

export function WorkVisual({
  coverImageUrl,
  artPreset,
  alt,
  uid,
  className = "",
}: {
  coverImageUrl?: string | null;
  artPreset: ArtPreset;
  alt: string;
  uid?: string;
  className?: string;
}) {
  if (coverImageUrl && coverImageUrl.trim()) {
    return (
      <img
        src={coverImageUrl}
        alt={alt}
        className={`w-full h-full object-cover block plate-artwork ${className}`}
      />
    );
  }
  return <ArtPlate preset={artPreset} uid={uid} className={className} />;
}
