import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-sans)"],
        note: ["var(--font-note)"],
      },
      colors: {
        chalk: {
          DEFAULT: "var(--lp-chalk)",
          deep: "var(--lp-deep-green)",
          line: "var(--lp-line-green)",
          ink: "var(--lp-text-dark)",
          muted: "var(--lp-muted-dark)",
        },
        paper: {
          DEFAULT: "var(--lp-paper)",
          sheet: "var(--lp-sheet)",
          sand: "var(--lp-sand)",
          ink: "var(--lp-text-paper)",
          muted: "var(--lp-muted-paper)",
        },
        pencil: "var(--lp-pencil)",
        redpen: "var(--lp-red-dark)",
        verdict: {
          concept: "var(--lp-v-concept)",
          barrier: "var(--lp-v-barrier)",
          both: "var(--lp-v-both)",
          unclear: "var(--lp-v-unclear)",
        },
        /* Remap legacy Tailwind utility colors cleanly onto our classroom palette */
        slate: {
          50: "#F6F1E4",
          100: "#EFE8D6",
          200: "#E2D8C0",
          300: "#CFC3A6",
          400: "#6C7A72",
          500: "#55655C",
          600: "#425249",
          700: "#2E3F36",
          800: "#1D3027",
          900: "#15231D",
          950: "#10261F",
        },
        indigo: {
          50: "#EEF5F1",
          100: "#DCEBE3",
          200: "#BDD7C9",
          300: "#8EBAA3",
          400: "#53947A",
          500: "#2B7A62",
          600: "#1F6F5B",
          700: "#185949",
          800: "#14473A",
          900: "#10362C",
          950: "#10261F",
        },
        emerald: {
          50: "#EEF6F3",
          100: "#D7ECE4",
          200: "#B1D9CA",
          300: "#7DC0A8",
          400: "#4AA184",
          500: "#2A8469",
          600: "#1F6F5B",
          700: "#195A4A",
          800: "#14483B",
          900: "#10372D",
          950: "#0B241D",
        },
      },
      borderRadius: {
        sheet: "20px",
      },
      boxShadow: {
        sheet:
          "0 1px 2px rgba(16, 38, 31, 0.05), 0 12px 32px -16px rgba(16, 38, 31, 0.14)",
        "sheet-lg":
          "0 4px 10px rgba(16, 38, 31, 0.08), 0 28px 64px -22px rgba(16, 38, 31, 0.24)",
        "chalk-sheet":
          "0 28px 70px -18px rgba(4, 14, 10, 0.62), 0 10px 24px -10px rgba(4, 14, 10, 0.42), 0 1px 0 rgba(255, 253, 248, 0.8) inset",
        pill: "0 14px 40px -12px rgba(4, 14, 10, 0.32), 0 2px 6px rgba(4, 14, 10, 0.14)",
      },
      transitionTimingFunction: {
        classroom: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
