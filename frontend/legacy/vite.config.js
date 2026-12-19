// Builds the ORIGINAL (2025) UI so it can be served next to the new one at  /old/
//   npm run build:legacy   →   frontend/public/old/   (Vite copies public/ into dist/ on the main build)
// It reuses the main app's node_modules, so there is nothing extra to install.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: here,
  base: "/old/",
  envDir: path.resolve(here, ".."), // same VITE_API_BASE as the main app
  plugins: [react()],
  css: { postcss: path.resolve(here, "postcss.config.js") },
  build: {
    outDir: path.resolve(here, "../public/old"),
    emptyOutDir: true,
    target: "es2020",
  },
});
