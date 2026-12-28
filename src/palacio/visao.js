// Occlusion culling por portais: só se desenha o cômodo que se enxerga daqui, porta por porta. Contas em planta (x, z), sem three.
// Cômodos: 0 a 4 são os quartos, 5 é o salão com os corredores, 6 é o lado de fora.
import { quartoDe } from "./colisao.js";

const G = Math.PI / 180, P = (r, a, lado = 0) => [r * Math.sin(a) + lado * Math.cos(a), -r * Math.cos(a) + lado * Math.sin(a)];
const PORTAS = [[5, 6, [-2.6, 24], [2.6, 24]]]; // cômodo, cômodo e as duas beiradas do vão
for (let i = 0; i < 5; i++) { const e = (i * 38 - 76) * G; PORTAS.push([5, i, P(16, e, -2.05), P(16, e, 2.05)]); }
for (let i = 0; i < 4; i++) { const d = (i * 38 - 57) * G; PORTAS.push([i, i + 1, P(16.85, d), P(19.95, d)]); }
export const SALAO = 5, FORA = 6;

// os quartos só vão até z = 2,4: dali até a porta da frente é salão e corredor de entrada
export const comodo = (x, z) => { if (z > 24) return FORA; const q = z > 3 ? -1 : quartoDe(x, z); return q < 0 ? SALAO : q; };
const volta = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const perto = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// escreve em v[0..6] o que se vê de (x, z) olhando para `rumo` (0 = norte), com `meia` de abertura para cada lado
export function enxergar(x, z, rumo, meia, v) {
  v.fill(0);
  const caminho = []; // uma linha reta não volta ao cômodo de onde saiu
  const entra = (c, lo, hi, de) => {
    v[c] = 1; caminho.push(c);
    for (const p of PORTAS) {
      if (p === de || (p[0] !== c && p[1] !== c)) continue;
      const outro = p[0] === c ? p[1] : p[0];
      if (caminho.includes(outro)) continue;
      if (perto(x, z, p[2], p[3]) < 0.8) { entra(outro, lo, hi, p); continue; } // no vão da porta: vê tudo o que a tela mostra
      const a = volta(Math.atan2(p[2][0] - x, z - p[2][1]) - rumo), b = a + volta(Math.atan2(p[3][0] - x, z - p[3][1]) - rumo - a);
      for (const giro of [-2 * Math.PI, 0, 2 * Math.PI]) {
        const l = Math.max(lo, Math.min(a, b) + giro), h = Math.min(hi, Math.max(a, b) + giro);
        if (l < h) entra(outro, l, h, p);
      }
    }
    caminho.pop();
  };
  entra(comodo(x, z), -meia, meia, null);
  if (v[0]) v[FORA] = 1; // o teto de vidro da estufa
  return v;
}
