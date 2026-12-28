import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync, readdirSync } from "node:fs";
import * as THREE from "three";

// O <Canvas> registra o three inteiro e impede o tree shaking. Aqui ele registra só as etiquetas que o src usa em JSX
// (mais as que o RoundedBox e o Html do drei usam por dentro). Etiqueta nova entra sozinha na próxima montagem.
const soOUsado = () => ({
  name: "three-so-o-usado", apply: "build", enforce: "pre",
  transform(codigo, id) {
    if (!/@react-three[\\/]fiber[\\/]dist[\\/]react-three-fiber\.esm\.js/.test(id)) return;
    const usa = new Set(["ExtrudeGeometry", "Group", "Mesh", "PlaneGeometry", "ShaderMaterial"]);
    for (const f of readdirSync("src", { recursive: true })) if (/\.[jt]sx$/.test(f)) for (const [, nome] of readFileSync("src/" + f, "utf8").matchAll(/<([a-z][A-Za-z0-9]*)/g)) { const c = nome[0].toUpperCase() + nome.slice(1); if (typeof THREE[c] === "function") usa.add(c); }
    if (!codigo.includes("extend(THREE)")) this.error("o @react-three/fiber mudou: rever three-so-o-usado");
    return { code: codigo.replace("extend(THREE)", `extend({ ${[...usa].map((c) => `${c}: THREE.${c}`).join(", ")} })`), map: null };
  },
});
// base "./" funciona tanto no Vercel quanto no GitHub Pages (davi17dev.github.io)
export default defineConfig({
  plugins: [soOUsado(), react(), tailwindcss()],
  base: "./",
  server: { port: 5180, strictPort: true },
  // páginas: a abertura nova, a página Sobre (modelo Elias) e a versão anterior e o palácio 3D
  build: { rollupOptions: { input: { index: "index.html", sobre: "sobre.html", anterior: "versao-anterior.html", palacio: "palacio.html" } } },
});
