/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "#DFE1E6",
        input: "#DFE1E6",
        ring: "#4C9AFF",
        background: "#F8F9FA",
        foreground: "#172B4D",
        sidebar: "#EBECF0",
        primary: {
          DEFAULT: "#0052CC",
          foreground: "#FFFFFF",
          hover: "#0747A6",
          light: "#DEEBFF",
        },
        secondary: {
          DEFAULT: "#5E6C84",
          foreground: "#172B4D",
        },
        muted: {
          DEFAULT: "#F4F5F7",
          foreground: "#97A0AF",
        },
        accent: {
          DEFAULT: "#F4F5F7",
          foreground: "#172B4D",
        },
        destructive: {
          DEFAULT: "#DE350B",
          foreground: "#FFFFFF",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#172B4D",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#172B4D",
        },
        success: {
          DEFAULT: "#00875A",
          bg: "#E3FCEF",
        },
        warning: {
          DEFAULT: "#FF991F",
          bg: "#FFF0B3",
        },
        danger: {
          DEFAULT: "#DE350B",
          bg: "#FFEBE6",
        },
      },
      fontFamily: {
        sans: ['Public Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        lg: "0.5rem",
        md: "0.375rem",
        sm: "0.25rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(9, 30, 66, 0.25)",
        dropdown: "0 4px 8px -2px rgba(9, 30, 66, 0.25), 0 0 1px rgba(9, 30, 66, 0.31)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};