// Trajetos da câmera e a régua da rolagem. Tudo sai dos pontos (empties) do modelo; só three, para poder testar fora do navegador.
import { CatmullRomCurve3, Vector3 } from "three";

export const OLHO = 1.65;
// da parede das fotos até a parada: o mesmo raio (18,4) do centro das portas, então passar de quarto é só girar
export const DIST = 9.6;
const curva = (pts) => { const c = new CatmullRomCurve3(pts, false, "centripetal"); c.arcLengthDivisions = 600; return c; };

export function lerPontos(cena) {
  cena.updateMatrixWorld(true);
  const P = {};
  cena.traverse((o) => { if (!o.isMesh) { P[o.name] = o.getWorldPosition(new Vector3()); P[o.name].raio = o.scale.x; } });
  return P;
}
// ângulo a partir do norte (-z), positivo para a direita
export const angulo = (v) => Math.atan2(v.x, -v.z);
export const polar = (r, a, y = OLHO, v = new Vector3()) => v.set(r * Math.sin(a), y, -r * Math.cos(a));
// o empty da obra fica 0,2 m à frente da parede
export const raioParede = (P, i) => Math.hypot(P[`obra_${i + 1}`].x, P[`obra_${i + 1}`].z) + 0.2;
export const parada = (P, i) => polar(raioParede(P, i) - DIST, angulo(P[`obra_${i + 1}`]));

export const rotaChegada = (P) => curva(["chegada", "portao", "patio", "escada", "entrada", "salao"].map((n) => P[n]));
const pontosIda = (P, i) => { const a = angulo(P[`obra_${i + 1}`]); return [P.salao, polar(5, a), P[`porta_${i + 1}`], polar(14, a), parada(P, i)]; };
export const rotaIda = (P, i) => curva(pontosIda(P, i));
export const rotaVolta = (P, i) => curva(pontosIda(P, i).reverse());

// ---------- régua: s é a rolagem em alturas de tela ----------
export const QUARTOS = 5, CHEGADA = 1.2, SAI = 1.4, IDA = 2; // chega ao salão, sai dele, entra no primeiro quarto
const VISTA = 0.5, FOTO = 0.35, PASSAGEM = 0.35, QUARTO = VISTA + 3 * FOTO;
export const SALAO = 1.3, TOTAL = IDA + QUARTOS * QUARTO + (QUARTOS - 1) * PASSAGEM;
export const inicio = (i) => IDA + i * (QUARTO + PASSAGEM);
export const fim = (i) => inicio(i) + QUARTO;
// as três fotos da rolagem são a principal, a segunda e a última
export const fotoDaParada = (k, n) => (k < 2 ? k : n - 1);
export const paradaDaFoto = (foto, n) => (foto < 1 ? foto : foto === n - 1 ? 2 : 1);
export const marca = (i, k = -1) => inicio(i) + (k < 0 ? VISTA * 0.6 : VISTA + FOTO * (k + 0.5));
// onde a rolagem está. Escreve em `o` (nada é alocado): quarto i com a parada k, ou o caminho até ele com u de 0 a 1
export function trecho(s, o) {
  o.i = Math.min(QUARTOS - 1, Math.max(0, Math.floor((s - IDA) / (QUARTO + PASSAGEM) + 1e-9)));
  o.k = -1; o.u = 0;
  if (s < CHEGADA) { o.tipo = "chegada"; o.u = s / CHEGADA; }
  else if (s < IDA) { o.tipo = "ida"; o.u = Math.max(0, (s - SAI) / (IDA - SAI)); }
  else if (s < fim(o.i) || o.i === QUARTOS - 1) { o.tipo = "quarto"; o.k = Math.min(2, Math.floor((s - inicio(o.i) - VISTA) / FOTO + 1e-9)); if (o.k < 0) o.k = -1; }
  else { o.tipo = "passagem"; o.u = (s - fim(o.i)) / PASSAGEM; }
  return o;
}
const tmp = {};
// em que quarto está (-1 é antes do primeiro; meio é entre dois): distância maior que 1 vira corte
export const local = (s) => { trecho(s, tmp); return tmp.tipo === "quarto" ? tmp.i : tmp.tipo === "passagem" ? tmp.i + 0.5 : -1; };
// menos movimento: só os pontos de parada
export function quantiza(s) {
  trecho(s, tmp);
  if (tmp.tipo === "chegada") return s < CHEGADA - 0.12 ? (Math.floor(tmp.u * 5) / 5) * CHEGADA : SALAO;
  if (tmp.tipo === "ida") return tmp.u < 0.5 ? SALAO : marca(0);
  if (tmp.tipo === "passagem") return tmp.u < 0.5 ? marca(tmp.i, 2) : marca(tmp.i + 1);
  return marca(tmp.i, tmp.k);
}

// Mola sem repique: leva o[k] até o alvo em cerca de 3 * T segundos; pode mudar de alvo no meio.
export function mola(o, vel, k, alvo, T, dt) {
  const w = 2 / T, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const d = o[k] - alvo, t = (vel[k] + w * d) * dt;
  vel[k] = (vel[k] - w * t) * e;
  o[k] = alvo + (d + t) * e;
}
