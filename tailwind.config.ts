import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Refined Studio White / Anodized Aluminum Rack Palette
        // NOTE: Do NOT define a color named `base` — it collides with Tailwind's `text-base` font-size utility!
        chassis: "#F2F2EE",
        "chassis-dark": "#E6E6E1",
        card: "#FFFFFF",
        subtle: "#D6D6D1",
        "subtle-dark": "#BFC0BA",
        screen: "#141413",
        "screen-grid": "#242422",
        "screen-text": "#FAF9F5",
        "screen-amber": "#FBBF24",
        primary: "#EA580C",
        "primary-hover": "#C2410C",
        "primary-active": "#9A3412",
        "text-main": "#111113",
        "text-muted": "#3F3F46",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        mono: [
          "var(--font-jetbrains-mono)",
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
