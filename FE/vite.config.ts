import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Connect } from "vite";

// The browser receives the original callback URL. Downstream dev middleware
// only needs the SPA path, never the authorization code.
const recoveryHeaders: Connect.NextHandleFunction = (req, res, next) => {
  if (req.url && /^\/reset-password\/?(?:\?|$)/i.test(req.url)) {
    req.url = "/reset-password";
    req.originalUrl = req.url;
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
  }
  next();
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: "private-recovery-page",
      configureServer(server) { server.middlewares.use(recoveryHeaders); },
      configurePreviewServer(server) { server.middlewares.use(recoveryHeaders); },
    },
    react(),
    tailwindcss(),
  ],
  server: {
    // Vite's HTML serving step replaces earlier Cache-Control headers.
    headers: { "Cache-Control": "no-store" },
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: false },
    },
  },
});
