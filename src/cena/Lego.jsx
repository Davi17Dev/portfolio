import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { P as FIGURA, SEGS as LINHAS } from "./Constelacao.jsx";
import * as THREE from "three";
import { VERDES } from "./paleta.js";
import { useGiro, aplicarGiro } from "./giro.js";
import { TIRO } from "./Fundo.jsx";
import { usePecas, LEGO_GLB } from "./modelo.js";

// O boneco vem do modelo pintado no Blender (public/modelos/lego-davi.glb), já cortado
// em peças: pés, pernas, quadril, tronco, braços, mãos, pescoço, cabeça e cabelo.
const LIMA = VERDES.lima;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);
const voltaComPulo = (t) => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// Pivôs das peças no modelo (unidades do boneco, pé em y = 0)
const OMBRO = { E: [-0.7, 2.18, 0], D: [0.66, 2.18, 0] };
const MAO = { E: [-0.94, 1.3, 0.1], D: [0.87, 1.3, 0.1] };

// Cada peça: nome, onde ela fica (unidades do boneco, pé em y = 0) e quando chega.
const ORDEM = ["peE", "peD", "pernaE", "pernaD", "quadril", "tronco", "bracoE", "bracoD", "maoE", "maoD", "pescoco", "cabeca", "cabelo"];
const INTERVALO = 0.22;
const T_PRIMEIRA = 1.45; // a primeira peça encaixa (antes disso: constelação e listra)
const T_LIBERA = 0.42; // quanto tempo as estrelas de uma peça levam da listra até ela
const ALTURA_BONECO = 3.75;

/**
 * O Davi em peças de Lego, montado peça por peça a partir de estrelas.
 * ativo: monta (ou desmonta rápido).  area: { x, y, altura } do retrato.
 */
export default function Lego({ ativo, area, areaDesenho, aoMontar, tiro }) {
  const explosao = useRef(null);
  const { viewport, pointer } = useThree();
  const boneco = useRef();
  const pecas = useRef({});
  const estrelas = useRef();
  const inicio = useRef(-1);
  const montado = useRef(false);
  const visivel = useRef(0);

  const escala = (area.altura * 0.82) / ALTURA_BONECO;
  const modelo = usePecas(LEGO_GLB, { aspereza: 0.3 });
  const arrasto = useGiro(ativo);
  const ombroD = useRef();

  // estrelas: o Davi 2D vira a constelação dele (onde ele estava, à esquerda),
  // a constelação se estica numa listra de estrelas que atravessa a tela,
  // e a listra vai alimentando as peças, de baixo para cima.
  const POR_PECA = 18;
  const NE = ORDEM.length * POR_PECA;
  const est = useMemo(() => {
    const D = areaDesenho || { x: area.x - viewport.width * 0.25, y: area.y, altura: area.altura };
    const k = D.altura * 0.95;
    const amostras = FIGURA.map(([x, y]) => [x, y]);
    for (let i = amostras.length; i < NE; i++) {
      const [a, b] = LINHAS[i % LINHAS.length];
      const f = ((i * 0.381966) % 1);
      amostras.push([FIGURA[a][0] + (FIGURA[b][0] - FIGURA[a][0]) * f, FIGURA[a][1] + (FIGURA[b][1] - FIGURA[a][1]) * f]);
    }
    amostras.sort((p, q) => p[1] - q[1]); // pés primeiro: viram as primeiras peças
    const fig = new Float32Array(NE * 3), rnd = new Float32Array(NE), pos = new Float32Array(NE * 3), cor = new Float32Array(NE * 3);
    for (let i = 0; i < NE; i++) {
      fig.set([D.x + amostras[i][0] * k, D.y + amostras[i][1] * k, 0.3], i * 3);
      rnd[i] = Math.random();
      pos.set([0, -50, 0], i * 3);
    }
    // a cabeça da listra fica do lado esquerdo do boneco, na altura das pernas; a cauda sai pela esquerda da tela
    const cabeca = [area.x - area.altura * 0.42, area.y - area.altura * 0.22];
    const L = cabeca[0] + viewport.width / 2 + 0.6;
    return { fig, rnd, pos, cor, D, cabeca, L };
  }, [viewport.width, viewport.height, area.x, area.y, area.altura, areaDesenho?.x, areaDesenho?.y, areaDesenho?.altura]);

  useEffect(() => {
    if (ativo) {
      inicio.current = -1; // começa no próximo quadro
      montado.current = false;
      // se ele tinha explodido, as peças voltam para o lugar antes de montar de novo
      if (explosao.current) {
        Object.values(pecas.current).forEach((g) => {
          const o = g.userData.orig;
          if (o) { g.position.copy(o.p); g.rotation.copy(o.r); }
        });
        explosao.current = null;
      }
    }
  }, [ativo]);

  const alvo = useMemo(() => new THREE.Vector3(), []);
  const lima = useMemo(() => new THREE.Color(LIMA), []);
  const branco = useMemo(() => new THREE.Color("#ecfdf3"), []);
  const cTmp = useMemo(() => new THREE.Color(), []);

  // onde a estrela i está na listra no instante T (ainda não liberada)
  const naListra = (i, T, t, out) => {
    const { fig, rnd, D, cabeca, L } = est;
    const u = i / NE;
    // 0,4–1,25 s: a cabeça da listra sai de onde estava o 2D e vai até o lado do Lego
    const viagem = suave(clamp01((T - 0.4) / 0.85));
    const hx = D.x + (cabeca[0] - D.x) * viagem, hy = D.y - D.altura * 0.3 + (cabeca[1] - D.y + D.altura * 0.3) * viagem;
    // a listra anda para a frente conforme as peças vão usando as estrelas da ponta
    const velocidade = L / (ORDEM.length * INTERVALO);
    const d = Math.max(0, u * L * (0.25 + 0.75 * viagem) - Math.max(0, T - (T_PRIMEIRA - T_LIBERA)) * velocidade);
    const onda = Math.sin(d * 1.7 - t * 4.2 + rnd[i] * 0.6) * area.altura * 0.05 * Math.min(1, d * 1.5);
    const sx = hx - d, sy = hy + onda + (rnd[i] - 0.5) * area.altura * 0.035, sz = 0.25 + (rnd[i] - 0.5) * 0.25;
    // 0–0,4 s: a constelação acende no lugar do 2D; depois se desfaz na listra
    const m = suave(clamp01((T - 0.35 - u * 0.25) / 0.55));
    const i3 = i * 3;
    out[0] = fig[i3] + (sx - fig[i3]) * m;
    out[1] = fig[i3 + 1] + (sy - fig[i3 + 1]) * m;
    out[2] = fig[i3 + 2] + (sz - fig[i3 + 2]) * m;
    return m;
  };
  const S = useMemo(() => [0, 0, 0], []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (ativo && inicio.current < 0) inicio.current = t;
    const T = ativo ? t - inicio.current : 0;
    visivel.current += ((ativo ? 1 : 0) - visivel.current) * Math.min(1, dt * 12);
    // levou o tiro: segura montado até o raio chegar e então explode em pedaços
    const impacto = !ativo && tiro?.current ? tiro.current + TIRO.impacto : 0;
    const tExp = impacto ? performance.now() / 1000 - impacto : 0;
    if (impacto && tExp >= 0 && !explosao.current) {
      explosao.current = {};
      ORDEM.forEach((nome) => {
        const g = pecas.current[nome];
        if (!g || nome.startsWith("mao")) return;
        g.userData.orig = { p: g.position.clone(), r: g.rotation.clone() };
        const dx = g.position.x + (Math.random() - 0.5) * 1.2;
        const dy = g.userData.y - 1.6;
        explosao.current[nome] = {
          v: new THREE.Vector3(dx * 3.2, 3.2 + dy * 1.6 + Math.random() * 2.2, (Math.random() - 0.3) * 4.5),
          w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        };
      });
    }

    // o boneco gira seguindo o mouse, para dar para ver em 3D
    // (passar o mouse vira um pouco; clicar e arrastar dá a volta completa)
    if (boneco.current) aplicarGiro(boneco.current, arrasto, pointer, t, dt);

    ORDEM.forEach((nome, n) => {
      const g = pecas.current[nome];
      if (!g) return;
      const chegada = T_PRIMEIRA + n * INTERVALO;
      let s, queda, brilho;
      const voo = explosao.current?.[nome];
      if (impacto && voo) {
        // pedaço voando: velocidade + gravidade + girando; some depois de cair
        const o = g.userData.orig;
        g.position.set(o.p.x + voo.v.x * tExp, o.p.y + voo.v.y * tExp - 7 * tExp * tExp, o.p.z + voo.v.z * tExp);
        g.rotation.set(o.r.x + voo.w.x * tExp, o.r.y + voo.w.y * tExp, o.r.z + voo.w.z * tExp);
        g.scale.setScalar(Math.max(0.0001, 1 - clamp01((tExp - 1.0) / 0.5)));
        const b = Math.max(0, 1 - tExp / 0.3) * 1.6;
        g.traverse((m) => { if (m.material) m.material.emissiveIntensity = b; });
        return;
      }
      if (impacto && (tExp < 0 || nome.startsWith("mao"))) {
        s = 1; queda = 0; brilho = 0; // ainda montado (as mãos vão junto com os braços)
      } else if (ativo) {
        const p = clamp01((T - chegada) / 0.28);
        s = p <= 0 ? 0 : voltaComPulo(p);
        queda = (1 - clamp01((T - chegada) / 0.22)) * 0.9; // cai de cima e encaixa
        brilho = p > 0 ? Math.max(0, 1 - (T - chegada) / 0.45) * 1.4 : 0;
      } else {
        s = visivel.current;
        queda = 0;
        brilho = 0;
      }
      g.scale.setScalar(Math.max(0.0001, s));
      g.position.y = g.userData.y + queda;
      g.traverse((o) => { if (o.material) o.material.emissiveIntensity = brilho; });

      // estrelas desta peça: saem da ponta da listra e viram a peça
      g.getWorldPosition(alvo);
      for (let j = 0; j < POR_PECA; j++) {
        const i = n * POR_PECA + j;
        const i3 = i * 3;
        const sai = chegada - T_LIBERA + j * 0.006;
        const p = ativo ? clamp01((T - sai) / T_LIBERA) : 1;
        if (!ativo || p >= 1) {
          est.pos[i3 + 1] = -50;
          continue;
        }
        const m = naListra(i, T, t, S);
        const e = suave(p);
        const cx = (S[0] + alvo.x) / 2, cy = Math.max(S[1], alvo.y) + area.altura * 0.12, cz = (S[2] + alvo.z) / 2 + 0.3;
        const a = 1 - e;
        est.pos[i3] = a * a * S[0] + 2 * a * e * cx + e * e * alvo.x;
        est.pos[i3 + 1] = a * a * S[1] + 2 * a * e * cy + e * e * alvo.y;
        est.pos[i3 + 2] = a * a * S[2] + 2 * a * e * cz + e * e * alvo.z;
        // constelação: branquinha; listra: lima; ao virar peça, um brilho
        const acende = clamp01(T / 0.3);
        const pisca = 0.8 + 0.2 * Math.sin(t * 6 + i);
        cTmp.copy(branco).lerp(lima, m);
        const luz = acende * pisca * (p > 0 ? 1 + Math.sin(Math.PI * p) * 0.8 : 1);
        est.cor[i3] = cTmp.r * luz;
        est.cor[i3 + 1] = cTmp.g * luz;
        est.cor[i3 + 2] = cTmp.b * luz;
      }
    });

    // depois de montado: acena (braço gira no ombro, como um Lego de verdade)
    const fim = T_PRIMEIRA + ORDEM.length * INTERVALO + 0.3;
    if (ombroD.current) {
      const w = ativo ? clamp01((T - fim) / 0.3) * (1 - clamp01((T - fim - 1.8) / 0.4)) : 0;
      ombroD.current.rotation.x = -2.5 * w + Math.sin(t * 9) * 0.25 * w;
    }
    // a cabeça vira de leve (o cabelo vai junto)
    for (const nome of ["cabeca", "cabelo"]) {
      const g = pecas.current[nome];
      if (g && !explosao.current) g.rotation.y = Math.sin(t * 0.7) * 0.15;
    }
    if (ativo && T > fim && !montado.current) {
      montado.current = true;
      aoMontar?.();
    }

    if (estrelas.current) {
      estrelas.current.geometry.attributes.position.needsUpdate = true;
      estrelas.current.geometry.attributes.color.needsUpdate = true;
    }
  });

  const reg = (nome, y) => (el) => {
    if (el) {
      el.userData.y = y;
      pecas.current[nome] = el;
    }
  };

  // peça simples: o grupo fica no pivô (y) e a malha volta para o lugar dela
  const peca = (nome, y) => (
    <group ref={reg(nome, y)} position={[0, y, 0]}>
      <primitive object={modelo[nome]} position={[0, -y, 0]} />
    </group>
  );
  // braço: gira no ombro; a mão vai junto (encaixada na ponta da manga)
  const braco = (l, refOmbro) => {
    const [ox, oy, oz] = OMBRO[l], [mx, my, mz] = MAO[l];
    return (
      <group ref={reg("braco" + l, oy)} position={[ox, oy, oz]}>
        <group ref={refOmbro}>
          <primitive object={modelo["braco" + l]} position={[-ox, -oy, -oz]} />
          <group ref={reg("mao" + l, my - oy)} position={[mx - ox, my - oy, mz - oz]}>
            <primitive object={modelo["mao" + l]} position={[-mx, -my, -mz]} />
          </group>
        </group>
      </group>
    );
  };

  return (
    <group position={[area.x, area.y - area.altura * 0.41, 0]} scale={escala}>
      <group ref={boneco}>
        {peca("peE", 0.2)}
        {peca("peD", 0.2)}
        {peca("pernaE", 0.5)}
        {peca("pernaD", 0.5)}
        {peca("quadril", 0.9)}
        {peca("tronco", 1.8)}
        {braco("E")}
        {braco("D", ombroD)}
        {peca("pescoco", 2.54)}
        {peca("cabeca", 2.6)}
        {peca("cabelo", 2.6)}
      </group>

      {/* as estrelas vivem fora do boneco (coordenadas da cena), por isso desfazem a escala */}
      <points ref={estrelas} frustumCulled={false} scale={1 / escala} position={[-area.x / escala, -(area.y - area.altura * 0.41) / escala, 0]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={est.pos} count={NE} itemSize={3} />
          <bufferAttribute attach="attributes-color" array={est.cor} count={NE} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.07} vertexColors depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}
