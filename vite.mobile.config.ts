/**
 * Standalone Vite config used to produce the SPA bundle that Capacitor ships
 * on Android. The default `vite.config.ts` builds the TanStack Start SSR
 * server used for the web preview / deploy; Capacitor needs a static entry.
 *
 *   bun run build:mobile   # → dist-mobile/
 *   npx cap sync android
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tsConfigPaths(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": resolve(process.cwd(), "src") },
  },
  build: {
    outDir: "dist-mobile",
    emptyOutDir: true,
    target: "es2020",
    sourcemap: false,
  },
});