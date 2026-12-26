import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--color-bg) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        "surface-2": "rgb(var(--color-surface-2) / <alpha-value>)",
        ink: "rgb(var(--color-ink) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        line: "rgb(var(--color-line) / <alpha-value>)",
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        "accent-soft": "rgb(var(--color-accent-soft) / <alpha-value>)",
        contrast: "rgb(var(--color-contrast) / <alpha-value>)",
        success: "rgb(var(--color-success) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        "reader-bg": "#0E0E10",
        "reader-panel": "#18181B",
        "reader-panel-2": "#1F1F23",
        "reader-border": "rgba(255,255,255,0.08)",
        "reader-text": "#EDEBE6",
        "reader-muted": "#9A9893",
        "reader-accent": "#D9532F",
        "reader-accent-2": "#E86A43",
        "reader-success": "#34D399",
        "reader-danger": "#F87171",
      },
      borderRadius: {
        card: "24px",
        md: "14px",
        pill: "999px",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-literata)", "Georgia", "serif"],
        reader: ["var(--font-literata)", "Georgia", "serif"],
        hindi: ["var(--font-noto-serif-dev)", "var(--font-literata)", "serif"],
        "reader-serif": [
          "var(--font-lora)",
          "var(--font-noto-sans-dev)",
          "Georgia",
          "serif",
        ],
        "reader-hindi": [
          "var(--font-noto-sans-dev)",
          "var(--font-noto-serif-dev)",
          "sans-serif",
        ],
        "reader-ui": ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(17, 17, 17, 0.04), 0 12px 32px rgba(17, 17, 17, 0.05)",
        lift: "0 2px 4px rgba(17, 17, 17, 0.04), 0 18px 40px rgba(17, 17, 17, 0.08)",
        "reader-card": "0 20px 60px rgba(0, 0, 0, 0.28)",
        "reader-page": "0 24px 70px rgba(0, 0, 0, 0.45)",
      },
      keyframes: {
        "sheet-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        "sheet-left": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "pop-in": {
          from: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.45" },
          "100%": { transform: "scale(1.75)", opacity: "0" },
        },
      },
      animation: {
        "sheet-up": "sheet-up 220ms cubic-bezier(0.16, 1, 0.3, 1)",
        "sheet-left": "sheet-left 220ms cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-in": "fade-in 200ms ease-out",
        "pop-in": "pop-in 200ms ease-out",
        "pulse-ring": "pulse-ring 1.4s ease-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
