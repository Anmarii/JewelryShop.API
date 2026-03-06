import tailwindcssAnimate from "tailwindcss-animate";
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        gold: { DEFAULT: "hsl(var(--gold))", foreground: "hsl(var(--gold-foreground))" },
      },
      borderRadius: {
        xl: "1.25rem",
        lg: "1rem",
        md: "0.8rem",
        sm: "0.6rem",
      },
      boxShadow: {
        soft: "0 8px 26px rgba(20, 35, 29, 0.10)",
        card: "0 18px 46px rgba(17, 24, 39, 0.16)",
      },
      backgroundImage: {
        "storefront-glow":
          "radial-gradient(1000px circle at 12% 0%, rgba(74,120,96,0.20), transparent 54%)," +
          "radial-gradient(750px circle at 88% 8%, rgba(124,58,237,0.14), transparent 56%)," +
          "linear-gradient(180deg, rgba(255,255,255,0.92), rgba(246,250,247,0.98))",
        "violet-red": "linear-gradient(120deg, rgba(124,58,237,0.96), rgba(220,38,38,0.90))",
        "orange-red": "linear-gradient(125deg, rgba(251,146,60,0.96), rgba(220,38,38,0.92))",
        onyx: "linear-gradient(135deg, rgba(24,24,27,1), rgba(39,39,42,0.94))",
      },
      keyframes: {
        "float-soft": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-4px)" },
        },
      },
      animation: {
        "float-soft": "float-soft 6s ease-in-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;