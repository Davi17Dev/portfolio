// node src/palacio/visao.teste.mjs : nenhum cômodo que um raio de visão alcança pode ficar escondido
import assert from "node:assert";
import { livre } from "./colisao.js";
import { FORA, SALAO, comodo, enxergar } from "./visao.js";
const vazio = [[], [], [], [], [], []], v = new Uint8Array(7);
let s = 5, raios = 0, escondidos = 0, casos = 0; const ale = () => (s = (s * 16807) % 2147483647) / 2147483647;
while (casos < 1500) {
  const r = Math.sqrt(ale()) * 27.5, a = (ale() - 0.5) * 6.283, x = r * Math.sin(a), z = -r * Math.cos(a);
  if (!livre(x, z, 0.01, vazio)) continue;
  casos++;
  const rumo = (ale() - 0.5) * 6.283, meia = 0.2 + ale() * 0.7;
  enxergar(x, z, rumo, meia, v); escondidos += 7 - v.reduce((t, q) => t + q);
  for (let k = 0; k <= 40; k++) {
    const g = rumo + meia * (k / 20 - 1);
    for (let d = 0.04; d < 60; d += 0.04) {
      const px = x + Math.sin(g) * d, pz = z - Math.cos(g) * d;
      if (!livre(px, pz, 0.001, vazio)) break;
      const c = comodo(px, pz); raios++;
      assert(v[c], `de ${x.toFixed(2)},${z.toFixed(2)} rumo ${rumo.toFixed(2)} vê o cômodo ${c}, que estava escondido`);
    }
  }
}
enxergar(0, 92, 0, 0.6, v); assert(v[FORA] && v[SALAO] && v[2] && !v[0] && !v[4], "da chegada só se vê o quarto do meio");
enxergar(0, 4, Math.PI, 0.5, v); assert(v[FORA] && ![0, 1, 2, 3, 4].some((n) => v[n]), "do salão, olhando para a entrada");
for (let z = 10; z <= 24; z += 0.5) for (const x of [-1.5, 0, 1.5]) { enxergar(x, z, 0, 0.35, v); assert(v[SALAO] && v[2] && !v[0] && !v[4], `entrando, em ${x},${z}`); }
console.log("ok;", casos, "posições,", (escondidos / casos).toFixed(1), "de 7 cômodos escondidos em média");
