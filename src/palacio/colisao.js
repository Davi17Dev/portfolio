// Colisão do modo jogo: funções puras em planta (x, z), sem three. As medidas são as do palacio.py; os círculos vêm do modelo.
const G = Math.PI / 180, EIXOS = [-76, -38, 0, 38, 76].map((a) => a * G), DIVISAS = [-95, -57, -19, 19, 57, 95].map((a) => a * G);
const SALAO = 10, DENTRO = 16, FUNDO = 27.6, CORREDOR = 2, PORTA = [16.9, 19.9], MEIA_PAREDE = 0.34; // com o batente
export const BONECO = 0.4;

// empties bate_<quarto>_<n> (0 é o salão): lista por quarto de { x, z, r }
export function lerCirculos(pontos) {
  const c = [[], [], [], [], [], []];
  for (const [nome, p] of Object.entries(pontos)) { const m = /^bate_(\d)_/.exec(nome); if (m) c[m[1]].push({ x: p.x, z: p.z, r: p.raio }); }
  return c;
}
// quarto em que o ponto está (0 a 4), ou -1 no salão e nos corredores
export function quartoDe(x, z) {
  if (Math.hypot(x, z) < DENTRO) return -1;
  return Math.min(4, Math.max(0, Math.floor((Math.atan2(x, -z) - DIVISAS[0]) / (38 * G))));
}
// um disco de raio b cabe aqui? `objetos` = false olha só paredes e colunas (câmera)
export function livre(x, z, b, circulos, objetos = true) {
  const r = Math.hypot(x, z), a = Math.atan2(x, -z);
  let dentro = r <= SALAO - b;
  for (const e of EIXOS) {
    const lado = r * Math.sin(a - e), frente = r * Math.cos(a - e);
    if (Math.abs(lado) <= CORREDOR - b && frente > 9 && frente < DENTRO + b + 0.2) dentro = true;
  }
  if (!dentro) {
    if (r < DENTRO + b || r > FUNDO - b || a < DIVISAS[0] || a > DIVISAS[5]) return false;
    for (let k = 0; k < 6; k++) {
      const frente = r * Math.cos(a - DIVISAS[k]);
      if (frente < 0 || Math.abs(r * Math.sin(a - DIVISAS[k])) >= MEIA_PAREDE + b) continue;
      if (k === 0 || k === 5 || frente < PORTA[0] + b || frente > PORTA[1] - b) return false;
    }
  }
  for (let q = 0; q < (objetos ? 6 : 1); q++) for (const c of circulos[q]) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + b) ** 2) return false;
  return true;
}
// anda o que der; batendo, desliza pela direção livre mais parecida. Muda p.x e p.z.
const DESVIOS = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1, 1.25, -1.25, 1.5, -1.5];
export function andar(p, dx, dz, circulos) {
  const total = Math.hypot(dx, dz), n = Math.ceil(total / 0.1); // passos menores que a parede mais fina
  for (let k = 0; k < n; k++) for (const g of DESVIOS) {
    const f = Math.cos(g) / n, c = Math.cos(g) * f, s = Math.sin(g) * f, x = p.x + dx * c - dz * s, z = p.z + dx * s + dz * c;
    if (livre(x, z, BONECO, circulos)) { p.x = x; p.z = z; break; }
  }
}
// quanto a câmera pode recuar do boneco sem atravessar parede
export function recuo(x, z, dx, dz, max, circulos) {
  for (let d = 0.15; d <= max; d += 0.15) if (!livre(x + dx * d, z + dz * d, 0.25, circulos, false)) return d - 0.15;
  return max;
}
