import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LearnersFam — Digital Archive & Gallery",
  description:
    "A curated digital gallery of educational apps, calm everyday tools, and casual family games by Ikhsan & Catherine—including the published STEM book STEM untuk PAUD & TK and browser games—at learnersfam.my.id.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://learnersfam.my.id"),
  openGraph: {
    title: "LearnersFam — Digital Archive & Gallery",
    description:
      "Educational apps, practical tools, and family games built by two curious minds.",
    siteName: "LearnersFam",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${cormorant.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-ivory text-obsidian selection:bg-obsidian selection:text-ivory overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
