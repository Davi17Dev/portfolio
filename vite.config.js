import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" funciona tanto no Vercel quanto no GitHub Pages (davi17dev.github.io)
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5180, strictPort: true },
  // duas páginas: a abertura nova e a versão anterior
  build: { rollupOptions: { input: { index: "index.html", anterior: "versao-anterior.html" } } },
});
