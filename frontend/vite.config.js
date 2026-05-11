import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  cacheDir: ".vite",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    // Windows/docker preview sessions in this workspace can keep files locked.
    // Avoid failing the build on cleanup; fresh hashed assets are emitted anyway.
    emptyOutDir: false,
  },
});
