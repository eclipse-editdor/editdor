/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("./tailwind.viewer.preset.cjs")],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {},
  },
};
