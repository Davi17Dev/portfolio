import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" funciona tanto no Vercel quanto no GitHub Pages (davi17dev.github.io)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  server: { port: 5180, strictPort: true },
  // páginas: a abertura nova, a página Sobre (modelo Elias) e a versão anterior e o palácio 3D
  build: { rollupOptions: { input: { index: "index.html", sobre: "sobre.html", anterior: "versao-anterior.html", palacio: "palacio.html" } } },
});
