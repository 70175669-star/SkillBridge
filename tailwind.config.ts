import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sb: {
          primary: "#176B87",
          "primary-hover": "#11566E",
          secondary: "#527C96",
          accent: "#D9EEF2",
          bg: "#F4F7F9",
          surface: "#FFFFFF",
          text: "#202B33",
          muted: "#667784",
          border: "#DCE4E9",
          success: "#21865A",
          warning: "#C58B25",
          error: "#C44D4D",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
