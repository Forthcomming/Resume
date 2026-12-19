import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        fog: { DEFAULT: "#E8EEF5", deep: "#D4DFED", soft: "#DFE8F0" },
        ink: { DEFAULT: "#1A2430", soft: "#3D5A7A", muted: "#6B87A8" },
        accent: { green: "#7EC8B0", gold: "#E8C84A", blue: "#6B9EC8", ai: "#9B8EF5" },
        brand: { DEFAULT: "#4F46E5", hover: "#4338CA", soft: "#EEF0FE" },
        landing: {
          bg: "#F4F7FA", ink: "#1A2430", muted: "#64748B", cta: "#0F1924",
          "accent-blue": "#60A5FA", "accent-teal": "#2DD4BF",
          "accent-purple": "#A78BFA", "accent-amber": "#FBBF24"
        },
      },
      fontFamily: { sans: ["Geist", "PingFang SC", "Microsoft YaHei", "system-ui", "sans-serif"] },
      borderRadius: { pill: "4px", card: "12px", panel: "16px", metric: "14px", landing: "24px" },
      boxShadow: {
        card: "0 4px 24px rgba(15,25,36,0.08), 0 1px 4px rgba(15,25,36,0.04)",
        "card-hover": "0 8px 40px rgba(15,25,36,0.12), 0 2px 8px rgba(15,25,36,0.06)",
        glass: "inset 0 1px 0 rgba(255,255,255,.85), 0 10px 30px rgba(53,89,128,.10)",
        "glass-hover": "inset 0 1px 0 rgba(255,255,255,.92), 0 16px 40px rgba(53,89,128,.15)",
        landing: "0 4px 24px rgba(30,41,59,0.06), 0 1px 4px rgba(30,41,59,0.04)",
        "landing-lg": "0 12px 40px rgba(30,41,59,0.1), 0 4px 12px rgba(30,41,59,0.06)"
      },
      maxWidth: { content: "1040px" },
    },
  },
  plugins: [],
} satisfies Config;
