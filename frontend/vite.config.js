import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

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

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), oldRedirect()],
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
