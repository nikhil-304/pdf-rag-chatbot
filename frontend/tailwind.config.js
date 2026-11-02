/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        bg: token("bg"),
        paper: token("paper"),
        ink: token("ink"),
        dim: token("dim"),
        faint: token("faint"),
        sky: token("sky"),
        tomato: token("tomato"),
        mint: token("mint"),
        sun: token("sun"),
        pink: token("pink"),
        lilac: token("lilac"),
        accent: token("accent"),
        hl: token("hl"),
        ok: token("ok"),
        danger: token("danger"),
      },
    },
  },
  plugins: [],
};
