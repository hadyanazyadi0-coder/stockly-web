import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        stockly: {
          blue: "#2563EB",
          dark: "#1E293B",
          waspada: "#EAB308",
          mendesak: "#F97316",
          kadaluarsa: "#EF4444",
          aman: "#10B981",
        },
      },
    },
  },
  plugins: [],
};
export default config;
