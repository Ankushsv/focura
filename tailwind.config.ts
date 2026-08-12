import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "var(--color-void)",
        surface: "var(--color-surface)",
        text: "var(--color-text)",
        primary: { DEFAULT: "#8b5cf6", dim: "#6d28d9" },
        accent: "#22d3ee",
        xp: "#fbbf24",
        priority: {
          critical: "#f43f5e",
          high: "#f97316",
          medium: "#38bdf8",
        },
        // Warm Minimal Design Tokens
        warm: {
          bg: "var(--color-warm-bg)",
          surface: "var(--color-warm-surface)",
          surface2: "var(--color-warm-surface2)",
          border: "var(--color-warm-border)",
          purple: "var(--color-warm-purple)",
          teal: "var(--color-warm-teal)",
          amber: "var(--color-warm-amber)",
          cream: "var(--color-warm-cream)",
          text: "var(--color-warm-text)",
          textMuted: "var(--color-warm-text-muted)",
          textHint: "var(--color-warm-text-hint)",
        },
        // Knight/Medieval Journey Theme Tokens
        realm: {
          bg: '#0f0d0b',        // slightly warmer
          surface: '#1c1915',   // warmer surface
          surface2: '#161310',
          border: 'rgba(255,245,235,0.07)',
          text: '#f2ebe2',      // slightly warmer white
          muted: 'rgba(242,235,226,0.45)',
          hint: 'rgba(242,235,226,0.2)',
          gold: '#e8975a',      // less saturated
          'gold-dim': 'rgba(232,151,90,0.12)',
          teal: '#4dd4bf',      // slightly muted
          purple: '#9370f0',    // slightly deeper
          crimson: '#e05959',   // less neon
          cream: '#f0e0cc',
        },
        structured: {
          putty: "var(--color-putty)",
          ink: "var(--color-ink)",
          bone: "var(--color-bone)",
          chalk: "var(--color-chalk)",
          vellum: "var(--color-vellum)",
          graphite: "var(--color-graphite)",
          ash: "var(--color-ash)",
          paper: "var(--color-paper)",
        },
      },
      fontFamily: {
        sans: ["var(--font-lexend)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        davinci: ["var(--font-davinci)", "var(--font-serif)", "Georgia", "serif"],
        "helvetica-now": ["var(--font-helvetica-now)", "var(--font-inter)", "sans-serif"],
        space: ["var(--font-lexend)", "system-ui", "sans-serif"],
        quicksand: ["var(--font-quicksand)", "system-ui", "sans-serif"],
        atkinson: ["var(--font-atkinson)", "sans-serif"],
        caveat: ["var(--font-caveat)", "cursive"],
        mono: ["var(--font-mono)", "monospace"],
        cinzel: ["var(--font-cinzel)", "Cinzel Decorative", "serif"],
        quick: ["var(--font-quicksand)", "Quicksand", "sans-serif"],
        lora: ["var(--font-lora)", "Lora", "serif"],
      },
      fontSize: {
        xs: ["11px", { lineHeight: "1.5" }],
        sm: ["13px", { lineHeight: "1.6" }],
        base: ["15px", { lineHeight: "1.65" }],
        md: ["17px", { lineHeight: "1.7" }],
        lg: ["20px", { lineHeight: "1.5" }],
        xl: ["26px", { lineHeight: "1.3" }],
        "2xl": ["34px", { lineHeight: "1.2" }],
        "3xl": ["48px", { lineHeight: "1.15" }],
      },
    },
  },
  plugins: [],
};

export default config;
