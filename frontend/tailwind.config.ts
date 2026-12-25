import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#F5F5F5",
        surface: "#FFFFFF",
        "surface-2": "#FAFAFA",
        ink: "#111111",
        muted: "#6B7280",
        line: "#E5E7EB",
        accent: "#FF6B3D",
        "accent-soft": "#FFF1EC",
        success: "#10B981",
        danger: "#EF4444",
        warning: "#F59E0B",
      },
      borderRadius: {
        card: "24px",
        md: "14px",
        pill: "999px",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        reader: ["var(--font-lora)", "Georgia", "serif"],
        hindi: ["var(--font-noto)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(17, 17, 17, 0.04), 0 12px 32px rgba(17, 17, 17, 0.05)",
        lift: "0 2px 4px rgba(17, 17, 17, 0.04), 0 18px 40px rgba(17, 17, 17, 0.08)",
      },
      keyframes: {
        "sheet-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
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
        "sheet-up": "sheet-up 300ms cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-in": "fade-in 220ms ease-out",
        "pop-in": "pop-in 300ms ease-out",
        "pulse-ring": "pulse-ring 1.4s ease-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
