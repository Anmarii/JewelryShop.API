import tailwindcssAnimate from "tailwindcss-animate";
import type { Config } from "tailwindcss";

const svgToDataUri = (svg: string) =>
  `data:image/svg+xml,${encodeURIComponent(svg)
    .replace(/%0A/g, "")
    .replace(/%20/g, " ")
    .replace(/#/g, "%23")}`;

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem", screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        // shadcn tokens (kontrolowane przez globals.css)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },

        // brand token: gold
        gold: {
          DEFAULT: "hsl(var(--gold))",
          foreground: "hsl(var(--gold-foreground))",
        },
      },

      borderRadius: {
        xl: "1.25rem",
        lg: "1rem",
        md: "0.8rem",
        sm: "0.6rem",
      },

      boxShadow: {
        // neutralne, "premium" — bez zielonego zabarwienia
        soft: "0 2px 16px rgba(0,0,0,0.06)",
        card: "0 12px 30px rgba(0,0,0,0.10)",
      },

      backgroundImage: {
        // spokojne, premium tło pod hero/landing (subtelny "gold haze")
        "lux-hero":
          "radial-gradient(900px circle at 20% 10%, rgba(154,123,79,0.14), transparent 55%)," +
          "linear-gradient(180deg, rgba(255,255,255,0.0), rgba(0,0,0,0.02))",

        // Twoje jungle tło (opcjonalnie używaj na wybranych sekcjach)
        "amazon-hero":
          "radial-gradient(1000px circle at 15% 10%, rgba(16,185,129,0.26), transparent 55%)," +
          "radial-gradient(900px circle at 85% 20%, rgba(250,204,21,0.22), transparent 52%)," +
          "radial-gradient(1200px circle at 50% 100%, rgba(34,197,94,0.16), transparent 60%)," +
          "linear-gradient(180deg, hsl(155 55% 8%), hsl(155 55% 5%))",

        "rain-sheen":
          "linear-gradient(120deg, rgba(255,255,255,0.0) 0%, rgba(255,255,255,0.12) 20%, rgba(255,255,255,0.0) 40%)," +
          "linear-gradient(120deg, rgba(16,185,129,0.0) 0%, rgba(16,185,129,0.10) 18%, rgba(16,185,129,0.0) 36%)",

        "leaf-pattern": svgToDataUri(`
          <svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
            <rect width="240" height="240" fill="transparent"/>
            <g opacity="0.28">
              <path d="M52 170c30-35 70-48 98-43-9 28-32 68-72 83-17 6-27 2-26-12z"
                    fill="rgb(16,185,129)"/>
              <path d="M170 70c-35 30-48 70-43 98 28-9 68-32 83-72 6-17 2-27-12-26z"
                    fill="rgb(34,197,94)"/>
              <path d="M70 62c24 14 44 42 48 70-28-4-62-20-78-46-8-12-4-22 30-24z"
                    fill="rgb(250,204,21)"/>
            </g>
          </svg>
        `),

        "leaf-sheen":
          "linear-gradient(135deg, rgba(16,185,129,0.16), rgba(250,204,21,0.10), rgba(255,255,255,0) 60%)",
      },

      keyframes: {
        "rain-drift": {
          "0%": { transform: "translateX(-8%) translateY(-8%)" },
          "100%": { transform: "translateX(8%) translateY(8%)" },
        },
        "leaf-float": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "mist-pulse": {
          "0%, 100%": { opacity: "0.9" },
          "50%": { opacity: "0.75" },
        },
      },

      animation: {
        "rain-drift": "rain-drift 8s ease-in-out infinite",
        "leaf-float": "leaf-float 5.5s ease-in-out infinite",
        "mist-pulse": "mist-pulse 6s ease-in-out infinite",
      },
    },
  },

  plugins: [tailwindcssAnimate],
};

export default config;