import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(214, 20%, 25%)",
        primary: {
          DEFAULT: "#f5d673",
          foreground: "#0f172a",
        },
      },
      boxShadow: {
        card: "0 20px 60px -30px rgba(15, 23, 42, 0.7)",
      },
    },
  },
  plugins: [],
};

export default config;