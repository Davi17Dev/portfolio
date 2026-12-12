import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" para funcionar no GitHub Pages (davi17dev.github.io)
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5180, strictPort: true },
});
