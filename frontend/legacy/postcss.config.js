// Explicit config path: the build runs from frontend/, so a bare `tailwindcss: {}` would pick up the
// NEW app's tailwind.config.js (wrong content globs, wrong colours) instead of this folder's.
const path = require("node:path");

module.exports = {
  plugins: {
    tailwindcss: { config: path.join(__dirname, "tailwind.config.js") },
    autoprefixer: {},
  },
};
