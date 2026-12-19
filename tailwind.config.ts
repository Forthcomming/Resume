import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Lavender desk palette (app UI)
        fog: {
          DEFAULT: "#EBE8F5",
          deep: "#DED9F0",
          soft: "#F4F2FB",
        },
        ink: {
          DEFAULT: "#1B1730", // primary text
          soft: "#4E4A63", // secondary text
          muted: "#8B86A1", // helper text
        },
        // Single signature accent: phrasings, links, "currently editing"
        signal: {
          DEFAULT: "#7C5CFC",
          deep: "#6A4AE0",
          soft: "#EEEBFD",
          ink: "#5F41E8",
        },
        line: "#E7E4F2",
        footer: "#1A1F2E",
        // accent colors (data / charts only)
        accent: {
          green: "#22B07D",
          gold: "#E8C84A",
          blue: "#6B9EC8",
          ai: "#9B8EF5",
        },
        // primary CTA
        brand: {
          DEFAULT: "#7C5CFC",
          hover: "#6A4AE0",
          soft: "#EEEBFD",
        },
        // landing page tokens (scoped; do not affect app UI)
        landing: {
          bg: "#F4F2FB",
          ink: "#1B1730",
          muted: "#6E6A82",
          cta: "#7C5CFC",
          dark: "#221A45",
          "accent-blue": "#7C5CFC",
          "accent-teal": "#22B07D",
          "accent-purple": "#9D8BFF",
          "accent-amber": "#F59E0B",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-outfit)",
          "var(--font-noto)",
          "system-ui",
          "sans-serif",
        ],
      },
      borderRadius: {
        pill: "4px",
        card: "12px",
        panel: "16px",
        metric: "14px",
        landing: "24px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(42,29,94,0.04), 0 8px 24px rgba(42,29,94,0.06)",
        "card-hover":
          "0 12px 40px rgba(42,29,94,0.14), 0 2px 8px rgba(42,29,94,0.06)",
        data: "0 12px 48px rgba(42,29,94,0.15), 0 4px 12px rgba(42,29,94,0.08)",
        glass: "0 1px 2px rgba(42,29,94,0.05)",
        "glass-hover": "0 12px 32px rgba(42,29,94,0.10), 0 1px 2px rgba(42,29,94,0.04)",
        paper: "0 2px 6px rgba(42,29,94,0.06), 0 24px 64px rgba(42,29,94,0.12)",
        landing:
          "0 4px 24px rgba(30,41,59,0.06), 0 1px 4px rgba(30,41,59,0.04)",
        "landing-lg":
          "0 12px 40px rgba(30,41,59,0.1), 0 4px 12px rgba(30,41,59,0.06)",
      },
      maxWidth: {
        content: "1100px",
      },
    },
  },
  plugins: [],
};

export default config;
