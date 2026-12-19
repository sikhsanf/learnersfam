import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        ivory: "#FAF7F2",
        paper: "#FCFBF8",
        obsidian: "#141311",
        charcoal: "#4A463F",
        muted: "#6E6960",
        plum: "#7C3A52",
        emeraldWing: "#0F766E",
        indigoWing: "#4338CA",
        crimsonWing: "#BE123C",
      },
    },
  },
  plugins: [],
};

export default config;
