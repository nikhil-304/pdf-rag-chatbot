import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// /old is the original UI (built from ./legacy into public/old). Make "/old" land on "/old/".
const oldRedirect = () => {
  const mw = (req, res, next) => {
    if (req.url === "/old" || req.url.startsWith("/old?")) {
      res.statusCode = 302;
      res.setHeader("Location", "/old/" + req.url.slice(4));
      return res.end();
    }
    // the dev server doesn't map a public folder to its index.html, so do it here
    if (req.url === "/old/" || req.url.startsWith("/old/?")) req.url = "/old/index.html" + req.url.slice(5);
    next();
  };
  return {
    name: "old-ui-redirect",
    // no `return`: Vite would treat a returned function as a post-middleware hook
    configureServer(server) {
      server.middlewares.use(mw);
    },
    configurePreviewServer(server) {
      server.middlewares.use(mw);
    },
  };
};

// /demo is the SAME app in demo mode (see mockApi.isDemo: every response is stubbed, no backend or Gemini).
//   dev/preview: serve the app for /demo
//   build:       also emit dist/demo/index.html so static hosts serve /demo/ without any rewrite rules
const demoRoute = () => {
  const mw = (req, _res, next) => {
    if (req.url === "/demo" || req.url.startsWith("/demo/") || req.url.startsWith("/demo?")) {
      req.url = "/" + (req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "");
    }
    next();
  };
  let outDir = "dist";
  return {
    name: "demo-route",
    configResolved(cfg) {
      outDir = cfg.build.outDir;
    },
    configureServer(server) {
      server.middlewares.use(mw);
    },
    configurePreviewServer(server) {
      server.middlewares.use(mw);
    },
    closeBundle() {
      const src = path.resolve(outDir, "index.html");
      if (!fs.existsSync(src)) return;
      fs.mkdirSync(path.resolve(outDir, "demo"), { recursive: true });
      fs.copyFileSync(src, path.resolve(outDir, "demo/index.html")); // asset URLs are absolute, so the copy works from /demo/
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), oldRedirect(), demoRoute()],
  server: {
    port: 3000,
    open: true,
    allowedHosts: [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.io"],
  },
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          motion: ["framer-motion"],
        },
      },
    },
  },
  css: {
    postcss: "./postcss.config.js",
  },
});
