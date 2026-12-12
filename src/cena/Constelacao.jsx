import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { VERDES } from "./paleta.js";

/**
 * As estrelas da constelação já estão no quadro (fracas); o lápis passa por cima delas ligando
 * uma na outra (cada estrela acende quando o lápis chega) e, com o desenho pronto, o Davi 2D pula (aoTerminar).
 * Pontos em frações da altura do quadro, a partir do centro (y para cima).
 */
export const P = [
  // cabeça (0-7)
  [0, 0.33], [-0.064, 0.304], [-0.09, 0.24], [-0.064, 0.176], [0, 0.15], [0.064, 0.176], [0.09, 0.24], [0.064, 0.304],
  // cabelo cacheado (8-12)
  [-0.105, 0.33], [-0.055, 0.39], [0.015, 0.405], [0.08, 0.38], [0.115, 0.315],
  // óculos (13-16)
  [-0.068, 0.25], [-0.016, 0.25], [0.016, 0.25], [0.068, 0.25],
  // ombros e pescoço (17-19), gravata (20), quadril (21-22)
  [-0.13, 0.1], [0, 0.12], [0.13, 0.1], [0, -0.03], [-0.085, -0.14], [0.085, -0.14],
  // braço esquerdo (23-24) e o direito acenando (25-26)
  [-0.18, -0.01], [-0.17, -0.13], [0.21, 0.13], [0.25, 0.25],
  // pernas e pés (27-32)
  [-0.085, -0.28], [-0.09, -0.41], [-0.15, -0.41], [0.085, -0.28], [0.09, -0.41], [0.15, -0.41],
];
const TRACOS = [
  [0, 1, 2, 3, 4, 5, 6, 7, 0],
  [2, 8, 9, 10, 11, 12, 6],
  [13, 14], [15, 16], [14, 15],
  [4, 18], [17, 18, 19], [18, 20],
  [17, 21, 22, 19],
  [17, 23, 24], [19, 25, 26],
  [21, 27, 28, 29], [22, 30, 31, 32],
];
export const SEGS = TRACOS.flatMap((t) => t.slice(1).map((b, i) => [t[i], b]));

// tempos (segundos desde que a etapa começou)
const T0 = 0.55; // o lápis encosta no primeiro ponto (as estrelas já estão no quadro)
const D_RISCO = 0.085; // tempo de cada traço
const D_PULA = 0.07; // tempo do lápis levantado indo para o começo do próximo traço
// o caminho do lápis: em cada traço ele desenha; entre um traço e outro, só anda (sem riscar)
const CAMINHO = (() => {
  const c = [];
  let t = T0, ultimo = TRACOS[0][0];
  for (const tr of TRACOS) {
    if (tr[0] !== ultimo) { c.push({ a: ultimo, b: tr[0], t, d: D_PULA, risca: false }); t += D_PULA; }
    for (let i = 1; i < tr.length; i++) { c.push({ a: tr[i - 1], b: tr[i], t, d: D_RISCO, risca: true }); t += D_RISCO; }
    ultimo = tr[tr.length - 1];
  }
  return c;
})();
const RISCOS = CAMINHO.filter((m) => m.risca); // na mesma ordem de SEGS
const T_FIM = CAMINHO[CAMINHO.length - 1].t + CAMINHO[CAMINHO.length - 1].d;
// quando cada estrela acende: a primeira vez que o lápis chega nela
const ACENDE = P.map((_, i) => {
  if (i === TRACOS[0][0]) return T0;
  const m = CAMINHO.find((m) => m.risca && (m.a === i || m.b === i));
  return m ? (m.a === i ? m.t : m.t + m.d) : T0;
});
const T_LINHAS = T_FIM; // o lápis sai do quadro
const T_BRILHO = T_FIM + 0.1;
export const T_PULO = T_BRILHO + 0.3; // o Davi pula para fora

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);

function textura(duro) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(duro ? 0.35 : 0.15, duro ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export default function Constelacao({ ativo, area, lapis, quadroFim, aoTerminar }) {
  const nucleo = useRef();
  const halo = useRef();
  const linhas = useRef();
  const estado = useRef({ inicio: -1, avisou: false, vis: 0 });

  const H = area.altura;
  const d = useMemo(() => {
    const base = P.map(([x, y]) => [area.x + x * H, area.y + y * H]);
    return {
      base,
      pos: new Float32Array(base.flatMap(([x, y]) => [x, y, 0.15])),
      corN: new Float32Array(P.length * 3),
      corH: new Float32Array(P.length * 3),
      seg: new Float32Array(SEGS.length * 6),
      corS: new Float32Array(SEGS.length * 6),
    };
  }, [area.x, area.y, H]);
  const tex = useMemo(() => ({ duro: textura(true), macio: textura(false) }), []);
  const cor = useMemo(() => ({ estrela: new THREE.Color(VERDES.brilho), lima: new THREE.Color(VERDES.lima) }), []);

  useFrame((state, dt) => {
    if (!nucleo.current) return;
    const t = state.clock.elapsedTime;
    const s = estado.current;
    if (ativo && s.inicio < 0) { s.inicio = t; s.avisou = false; }
    if (!ativo) { s.inicio = -1; if (quadroFim) quadroFim.current = 0; }
    const T = s.inicio < 0 ? -1 : t - s.inicio;

    // depois que o Davi pula, a constelação se apaga junto com o quadro (vira céu)
    const alvo = !ativo || T > T_PULO + 0.3 ? 0 : 1;
    s.vis += (alvo - s.vis) * Math.min(1, dt * (alvo < s.vis ? 2.2 : 10));

    const { base, pos, corN, corH, seg, corS } = d;
    const brilho = T > T_BRILHO ? Math.exp(-(T - T_BRILHO) * 3.5) : 0;

    // estrelas: já aparecem fracas logo no começo; acendem de vez quando o lápis chega nelas
    for (let i = 0; i < P.length; i++) {
      const ti = ACENDE[i];
      const ja = T < 0 ? 0 : suave(clamp01((T - (i % 7) * 0.025) / 0.3)); // surgem no quadro antes do lápis
      const ac = T < 0 ? 0 : clamp01((T - ti) / 0.12);
      const pop = T >= ti ? Math.exp(-(T - ti) * 6) : 0; // clarão quando acende
      const pisca = 0.85 + 0.15 * Math.sin(t * 3 + i * 1.7);
      const n = (ja * 0.38 + ac * 0.62) * pisca * (1 + brilho) * s.vis;
      corN.set([cor.estrela.r * n, cor.estrela.g * n, cor.estrela.b * n], i * 3);
      const h = (ja * 0.12 + ac * 0.25 + pop * 1.6 + brilho * 0.9) * s.vis;
      corH.set([cor.lima.r * h, cor.lima.g * h, cor.lima.b * h], i * 3);
    }

    // linhas: cada traço cresce atrás da ponta do lápis
    SEGS.forEach(([a, b], k) => {
      const r = RISCOS[k];
      const q = T < 0 ? 0 : clamp01((T - r.t) / r.d);
      const [ax, ay] = base[a], [bx, by] = base[b];
      seg.set([ax, ay, 0.12, ax + (bx - ax) * q, ay + (by - ay) * q, 0.12], k * 6);
      const l = (q > 0 ? 0.55 : 0) * (1 + brilho * 1.5) * s.vis;
      corS.set([cor.lima.r * l, cor.lima.g * l, cor.lima.b * l, cor.lima.r * l, cor.lima.g * l, cor.lima.b * l], k * 6);
    });

    // o lápis segue o caminho: risca os traços e pula (levantado) de um traço para o outro
    if (lapis) {
      if (T < 0 || T > T_LINHAS) lapis.current = null;
      else if (T < T0) {
        const [x0, y0] = base[TRACOS[0][0]];
        lapis.current = { x: x0, y: y0 + H * 0.05 * (1 - T / T0) };
      } else {
        const m = CAMINHO.find((m) => T < m.t + m.d) || CAMINHO[CAMINHO.length - 1];
        const f = clamp01((T - m.t) / m.d);
        const [ax, ay] = base[m.a], [bx, by] = base[m.b];
        const g = m.risca ? f : suave(f);
        lapis.current = { x: ax + (bx - ax) * g, y: ay + (by - ay) * g + (m.risca ? 0 : Math.sin(Math.PI * f) * H * 0.04) };
      }
    }

    if (T > T_PULO && !s.avisou) {
      s.avisou = true;
      if (quadroFim) quadroFim.current = performance.now() / 1000;
      aoTerminar?.();
    }

    nucleo.current.geometry.attributes.color.needsUpdate = true;
    halo.current.geometry.attributes.color.needsUpdate = true;
    const g = linhas.current.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  // a chave muda quando a janela muda de tamanho: as peças são recriadas no lugar novo
  // (trocar só o array de um atributo deixa a GPU com as posições antigas)
  return (
    <group key={`${area.x.toFixed(4)}|${area.y.toFixed(4)}|${H.toFixed(4)}`}>
      <lineSegments ref={linhas} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={d.seg} count={SEGS.length * 2} itemSize={3} />
          <bufferAttribute attach="attributes-color" array={d.corS} count={SEGS.length * 2} itemSize={3} />
        </bufferGeometry>
        <lineBasicMaterial vertexColors depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
      <points ref={halo} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={d.pos} count={P.length} itemSize={3} />
          <bufferAttribute attach="attributes-color" array={d.corH} count={P.length} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={H * 0.09} map={tex.macio} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <points ref={nucleo} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={d.pos} count={P.length} itemSize={3} />
          <bufferAttribute attach="attributes-color" array={d.corN} count={P.length} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={H * 0.035} map={tex.duro} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}
