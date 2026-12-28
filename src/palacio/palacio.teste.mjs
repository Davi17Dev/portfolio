// node src/palacio/palacio.teste.mjs : a régua vai e volta, e a colisão não deixa atravessar parede nem prende ninguém
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { SALAO, TOTAL, angulo, fotoDaParada, lerPontos, local, marca, parada, paradaDaFoto, quantiza, trecho } from "./rotas.js";
import { BONECO, andar, lerCirculos, livre, quartoDe } from "./colisao.js";

// régua
for (let i = 0; i < 5; i++) for (let k = -1; k < 3; k++) {
  const t = trecho(marca(i, k), {});
  assert(t.tipo === "quarto" && t.i === i && t.k === k, `marca ${i} ${k}`);
  assert.equal(quantiza(marca(i, k)), marca(i, k));
}
for (let n = 3; n <= 6; n++) for (let k = 0; k < 3; k++) assert.equal(paradaDaFoto(fotoDaParada(k, n), n), k);
let antes = -1;
for (let s = 0; s <= TOTAL; s += 0.001) { const l = local(s); assert(l >= antes && l - antes <= 1, "régua fora de ordem"); antes = l; }
assert.equal(antes, 4); assert.equal(local(SALAO), -1); assert.equal(trecho(TOTAL, {}).i, 4);

// colisão, com o modelo de verdade
globalThis.self = globalThis;
const b = readFileSync(new URL("../../public/modelos/palacio.glb", import.meta.url));
const { scene } = await new Promise((ok, erro) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), "", ok, erro));
const P = lerPontos(scene), C = lerCirculos(P);
assert(C.every((l) => l.length), "faltam círculos no modelo");
const alvos = [P.salao, ...[0, 1, 2, 3, 4].map((i) => parada(P, i))];
for (const a of alvos) assert(livre(a.x, a.z, BONECO, C), "parada ocupada");

// inunda a planta a partir do salão, andando de 10 em 10 cm
const L = 0.1, chave = (x, z) => x + "," + z, inundar = (de, tapa) => {
  const vistos = new Set([chave(...de)]), fila = [de];
  while (fila.length) { const [x, z] = fila.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = chave(x + dx, z + dz), X = (x + dx) * L, Z = (z + dz) * L;
    if (!vistos.has(k) && livre(X, Z, BONECO, C) && !(tapa && tapa(X, Z))) { vistos.add(k); fila.push([x + dx, z + dz]); }
  } }
  return vistos;
};
const casa = (v) => [Math.round(v.x / L), Math.round(v.z / L)];
const tudo = inundar(casa(P.salao));
for (const a of alvos) assert(tudo.has(chave(...casa(a))), "não dá para chegar");
// só pelas portas entre quartos: fecha os corredores
const portas = inundar(casa(alvos[1]), (x, z) => Math.hypot(x, z) < 16.4);
for (const a of alvos.slice(1)) assert(portas.has(chave(...casa(a))), "porta entre quartos fechada");
assert(!portas.has(chave(...casa(P.salao))));
// nenhum lugar livre fica isolado (preso) nem fora do palácio
let livres = 0;
for (let x = -300; x <= 300; x++) for (let z = -300; z <= 300; z++) if (livre(x * L, z * L, BONECO, C)) {
  livres++; assert(Math.hypot(x, z) * L < 27.3, "fora do palácio");
}
const ilhas = livres - tudo.size;
assert(ilhas < livres * 0.005, "bolsões isolados: " + ilhas);

// passeio ao acaso: cada passo cabe, não pula parede, e sempre dá para sair do lugar
let sorte = 1; const ale = () => (sorte = (sorte * 16807) % 2147483647) / 2147483647;
const p = { x: P.salao.x, z: P.salao.z }, foi = new Set(); let rumo = 0;
for (let n = 0; n < 400000; n++) {
  if (n % 25 === 0) rumo = ale() * Math.PI * 2;
  const x = p.x, z = p.z, d = n % 50 ? 3.5 / 60 : 3.5 / 20;
  andar(p, Math.sin(rumo) * d, Math.cos(rumo) * d, C);
  assert(livre(p.x, p.z, BONECO, C) && Math.hypot(p.x - x, p.z - z) <= d + 1e-9, "atravessou");
  if (n % 500 === 0) { foi.add(quartoDe(p.x, p.z)); let sai = false; for (let g = 0; g < 6.3; g += 0.4) { const q = { ...p }; andar(q, Math.sin(g) * 0.3, Math.cos(g) * 0.3, C); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.05) sai = true; } assert(sai, "preso"); }
}
console.log("ok; área livre", (livres * L * L).toFixed(0), "m², bolsões", ilhas, "casas; o passeio ao acaso visitou", [...foi].sort().join(" "), "| ângulo da obra 1:", (angulo(P.obra_1) * 57.3).toFixed(0));
