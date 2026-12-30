import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        jungle: {
          50: "#f1f8ec",
          100: "#dcefc9",
          200: "#bce197",
          300: "#9ad25f",
          400: "#7fc43f",
          500: "#5ea330",
          600: "#3e7d26",
          700: "#2d5a27",
          800: "#20421b",
          900: "#142a12",
          950: "#0d1b0c"
        },
        bark: {
          100: "#f3ece6",
          200: "#e2d1c3",
          400: "#8a5a35",
          500: "#6b4b33",
          600: "#54321a",
          700: "#3e2513",
          800: "#2a190c"
        },
        ember: {
          50: "#fff9ec",
          100: "#ffefc9",
          200: "#ffdf94",
          300: "#ffce62",
          400: "#f9b23c",
          500: "#f4a924",
          600: "#d88a12",
          700: "#b06e0d"
        }
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"]
      },
      boxShadow: {
        soft: "0 2px 12px -2px rgba(20, 42, 18, 0.06), 0 1px 3px rgba(20, 42, 18, 0.04)",
        card: "0 8px 28px -8px rgba(20, 42, 18, 0.10), 0 2px 6px -1px rgba(20, 42, 18, 0.04)",
        fab: "0 12px 28px -6px rgba(62, 125, 38, 0.45)"
      }
    }
  },
  plugins: []
};
export default config;
