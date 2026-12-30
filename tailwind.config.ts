import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { card: "var(--card)", drawer: "var(--drawer)", fg: "var(--fg)", muted: "var(--muted)", gold: "#7C3AED", gold2: "#5B21B6", ink: "#FFFFFF" } } },
  plugins: [],
} satisfies Config;
