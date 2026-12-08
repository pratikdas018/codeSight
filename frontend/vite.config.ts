import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const rendererPort = Number(process.env.CODESIGHT_RENDERER_PORT ?? 5180);

export default defineConfig({
  plugins: [react()],
  // Vercel needs absolute assets for refreshed nested routes. Packaged Electron
  // retains relative URLs because its renderer is opened from file://.
  base: (process.env.VERCEL === "1" || process.env.SEO_BUILD === "1") ? "/" : "./",
  server: {
    strictPort: true,
    host: "0.0.0.0",
    port: rendererPort,
  },
  preview: {
    host: "0.0.0.0",
    port: rendererPort + 100,
  },
  build: {
    outDir: "dist",
    manifest: true,
    assetsDir: "assets",
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    // Automatic splitting keeps shared React code in the entry graph. Grouping
    // all Monaco dependencies manually also pulled React into the editor chunk,
    // causing the public homepage to preload the entire workspace runtime.
  },
});
