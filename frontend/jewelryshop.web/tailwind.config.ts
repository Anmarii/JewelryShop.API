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
        border: "hsl(155 30% 25%)",
        input: "hsl(155 30% 25%)",
        ring: "hsl(145 85% 50%)",

        background: "hsl(155 55% 6%)",
        foreground: "hsl(145 80% 92%)",

        primary: {
          DEFAULT: "hsl(145 85% 48%)",
          foreground: "hsl(155 55% 6%)",
        },

        secondary: {
          DEFAULT: "hsl(160 70% 22%)",
          foreground: "hsl(145 80% 92%)",
        },

        muted: {
          DEFAULT: "hsl(155 40% 12%)",
          foreground: "hsl(145 40% 75%)",
        },

        accent: {
          DEFAULT: "hsl(140 90% 40%)",
          foreground: "hsl(155 55% 6%)",
        },

        destructive: {
          DEFAULT: "hsl(0 85% 60%)",
          foreground: "hsl(0 0% 98%)",
        },

        card: {
          DEFAULT: "hsl(155 55% 10%)",
          foreground: "hsl(145 80% 92%)",
        },

        popover: {
          DEFAULT: "hsl(155 55% 10%)",
          foreground: "hsl(145 80% 92%)",
        },

        gold: {
          DEFAULT: "hsl(46 100% 55%)",
          foreground: "hsl(30 100% 12%)",
        },
      },

      borderRadius: {
        xl: "1.25rem",
        lg: "1rem",
        md: "0.8rem",
        sm: "0.6rem",
      },

      boxShadow: {
        soft: "0 2px 12px hsl(145 85% 48% / 0.15)",
        card: "0 10px 30px hsl(145 85% 48% / 0.25)",
      },

      backgroundImage: {
        // ZMIANA: zamiast jasnego “mint” dajemy ciemną dżunglę na końcu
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

  plugins: [require("tailwindcss-animate")],
};

export default config;