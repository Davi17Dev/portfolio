import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" funciona tanto no Vercel quanto no GitHub Pages (davi17dev.github.io)
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5180, strictPort: true },
  // duas páginas: o site e o protótipo da nova abertura
  build: { rollupOptions: { input: { index: "index.html", prototipo: "prototipo.html" } } },
});
