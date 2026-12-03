/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2563EB",
          dark: "#1D4ED8",
          50: "#EFF6FF",
          100: "#DBEAFE",
          600: "#2563EB",
          700: "#1D4ED8",
        },
        accent: {
          DEFAULT: "#F97316",
          dark: "#EA580C",
        },
        bg: "#F8FAFC",
        surface: "#FFFFFF",
        textp: "#0F172A",
        texts: "#475569",
        borderc: "#E2E8F0",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        h1: ["56px", { lineHeight: "1.1", fontWeight: "700" }],
        h1m: ["36px", { lineHeight: "1.15", fontWeight: "700" }],
        h2: ["40px", { lineHeight: "1.15", fontWeight: "600" }],
        h2m: ["28px", { lineHeight: "1.2", fontWeight: "600" }],
        h3: ["28px", { lineHeight: "1.25", fontWeight: "600" }],
        h3m: ["22px", { lineHeight: "1.3", fontWeight: "600" }],
      },
      borderRadius: {
        card: "16px",
        input: "12px",
        pill: "999px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,23,42,0.04), 0 4px 16px rgba(15,23,42,0.06)",
        softer: "0 1px 3px rgba(15,23,42,0.05)",
        lift: "0 12px 32px rgba(15,23,42,0.12)",
        focus: "0 0 0 4px rgba(37,99,235,0.15)",
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        pulseBadge: {
          '0%,100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.15)', opacity: '0.85' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite linear',
        pulseBadge: 'pulseBadge 1.8s ease-in-out infinite',
        fadeUp: 'fadeUp 0.35s ease-out',
      },
    },
  },
  plugins: [],
}
