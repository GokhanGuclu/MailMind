import { defineConfig } from "vite";

export default defineConfig({
  // Entry point is index.html (Vite default) — served at http://localhost:5173/
  server: {
    open: true,
    port: 5173,
  },
});
