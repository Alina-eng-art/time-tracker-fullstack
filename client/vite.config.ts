import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// base: "./" — чтобы сборка работала и на GitHub Pages, и на Vercel
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    // запросы /api пересылаются на NestJS-сервер, поэтому CORS в разработке не мешает
    proxy: { "/api": "http://localhost:3000" },
  },
  test: { environment: "node" },
});
