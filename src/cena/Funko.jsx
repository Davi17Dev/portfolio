import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { TIRO } from "./Fundo.jsx";
import { VERDES } from "./paleta.js";
import { useGiro, aplicarGiro } from "./giro.js";
import { usePecas, FUNKO_GLB } from "./modelo.js";

// O boneco vem do modelo pintado no Blender (public/modelos/funko-davi.glb), em 3 peças:
// corpo, cabeça (com cabelo e óculos, balança na mola) e o braço direito (acena).
const LIMA = VERDES.lima;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);
const voltaComPulo = (t) => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const ALTURA = 3.9;
const PESCOCO = [0, 1.72, 0]; // pivô da cabeça de mola
const OMBRO = [0.47, 1.65, 0.14]; // pivô do braço que acena

/**
 * O Davi como boneco colecionável de vinil: cabeção, corpo pequeno, rosto simplificado
 * (nem realista demais, nem estranho demais) e a cabeça que balança.
 * ativo: aparece (ou some rápido).  area: { x, y, altura } do retrato.
 */
export default function Funko({ ativo, area, areaFinal, estagio, tiro, aoMontar }) {
  const { pointer } = useThree();
  const corpo = useRef();
  const raiz = useRef();
  const pescoco = useRef();
  const ombroD = useRef();
  const estrelas = useRef();
  const inicio = useRef(-1);
  const montado = useRef(false);
  const visivel = useRef(0);
  const mola = useRef({ x: 0, z: 0, vx: 0, vz: 0, ultimoGiro: 0, pulou: false });
  const arrasto = useGiro(ativo);

  const escala = (area.altura * 0.82) / ALTURA;
  const base = [area.x, area.y - area.altura * 0.41, 0];
  // no fim da abertura ele vai para o lado, para dar lugar ao texto
  const fimArea = areaFinal || area;
  const escalaFinal = (fimArea.altura * 0.82) / ALTURA;
  const baseFinal = [fimArea.x, fimArea.y - fimArea.altura * 0.41, 0];

  const modelo = usePecas(FUNKO_GLB, { aspereza: 0.45 });

  // estrelas: saem de onde estava o Lego, se espalham e giram até formar o Funko
  const NE = 520;
  const est = useMemo(() => {
    const ini = new Float32Array(NE * 3), fora = new Float32Array(NE * 3), alvo = new Float32Array(NE * 3);
    const pos = new Float32Array(NE * 3), cor = new Float32Array(NE * 3);
    const [bx, by] = base;
    const alt = area.altura * 0.82;
    for (let i = 0; i < NE; i++) {
      const y0 = by + Math.random() * alt;
      ini.set([bx + (Math.random() - 0.5) * alt * 0.35, y0, (Math.random() - 0.5) * 0.4], i * 3);
      const a = Math.random() * Math.PI * 2, r = alt * (0.45 + Math.random() * 0.5);
      fora.set([bx + Math.cos(a) * r, by + alt * 0.5 + Math.sin(a) * r * 0.8, (Math.random() - 0.5) * 2], i * 3);
      // alvo: um ponto dentro da silhueta (cabeção em cima, corpo embaixo)
      const naCabeca = Math.random() < 0.55;
      const hy = naCabeca ? 2.72 + (Math.random() - 0.5) * 1.8 : Math.random() * 1.9;
      const hx = (Math.random() - 0.5) * (naCabeca ? 2.1 : 1.0);
      alvo.set([bx + hx * escala, by + hy * escala, (Math.random() - 0.5) * 0.5], i * 3);
      pos.set([0, -50, 0], i * 3);
    }
    return { ini, fora, alvo, pos, cor };
  }, [area.x, area.y, area.altura]);

  useEffect(() => {
    if (ativo) {
      inicio.current = -1;
      montado.current = false;
      mola.current.pulou = false;
    }
  }, [ativo]);

  const lima = useMemo(() => new THREE.Color(LIMA), []);

  useFrame((state, dtBruto) => {
    const dt = Math.min(dtBruto, 0.1);
    const t = state.clock.elapsedTime;
    if (ativo && inicio.current < 0) {
      // vindo do tiro: espera o Lego explodir antes das estrelas formarem o Funko
      const espera = tiro?.current ? Math.max(0, tiro.current + TIRO.impacto + 0.55 - performance.now() / 1000) : 0;
      inicio.current = t + espera;
    }
    const T = ativo ? t - inicio.current : 0;
    visivel.current += ((ativo ? 1 : 0) - visivel.current) * Math.min(1, dt * 12);

    // 1) estrelas: 0–0,5 s se espalham; 0,5–1,3 s giram e se juntam no formato do boneco
    const POP = 1.25;
    for (let i = 0; i < NE; i++) {
      const i3 = i * 3;
      if (!ativo || T < 0 || T > POP + 0.8) { est.pos[i3 + 1] = -50; continue; }
      const atraso = (i % 40) * 0.004;
      const p1 = suave(clamp01((T - atraso) / 0.5));
      const p2 = clamp01((T - 0.5 - atraso) / (POP - 0.5));
      const e2 = p2 < 0.5 ? 4 * p2 * p2 * p2 : 1 - Math.pow(-2 * p2 + 2, 3) / 2; // entra e assenta macio
      let x = est.ini[i3] + (est.fora[i3] - est.ini[i3]) * p1;
      let y = est.ini[i3 + 1] + (est.fora[i3 + 1] - est.ini[i3 + 1]) * p1;
      let z = est.ini[i3 + 2] + (est.fora[i3 + 2] - est.ini[i3 + 2]) * p1;
      x += (est.alvo[i3] - x) * e2;
      y += (est.alvo[i3 + 1] - y) * e2;
      z += (est.alvo[i3 + 2] - z) * e2;
      // redemoinho em volta do boneco enquanto se juntam
      const ang = (1 - e2) * 2.6 * p1;
      const cx = base[0], dx = x - cx;
      // depois do "pop", a poeira que sobrou se acomoda em volta e some devagar
      const resto = clamp01((T - POP) / 0.8);
      const sobra = resto * (1 - resto) * 4 * (0.25 + (i % 7) * 0.05);
      const ga = ang + resto * 1.4;
      est.pos[i3] = cx + dx * Math.cos(ga) * (1 + sobra) - z * Math.sin(ga);
      est.pos[i3 + 1] = y + resto * resto * escala * 0.6 * ((i % 5) - 2) * 0.3;
      est.pos[i3 + 2] = dx * Math.sin(ga) + z * Math.cos(ga);
      const luz = T < POP ? 0.5 + p1 * 0.9 : (1 - suave(resto)) * 1.4;
      est.cor[i3] = lima.r * luz;
      est.cor[i3 + 1] = lima.g * luz;
      est.cor[i3 + 2] = lima.b * luz;
    }
    if (estrelas.current) {
      estrelas.current.geometry.attributes.position.needsUpdate = true;
      estrelas.current.geometry.attributes.color.needsUpdate = true;
    }

    // 2) o boneco "estoura" no lugar das estrelas, dando uma volta, e brilha em lima
    if (raiz.current) {
      let s, brilho = 0, volta = 0;
      if (ativo) {
        const p = clamp01((T - POP) / 0.45);
        s = p <= 0 ? 0 : voltaComPulo(p);
        volta = (1 - suave(clamp01((T - POP) / 0.9))) * Math.PI * 2;
        brilho = T > POP ? Math.max(0, 1 - (T - POP) / 0.6) * 1.2 : 0;
        if (T > POP && !mola.current.pulou) { mola.current.pulou = true; mola.current.vx += 7; }
      } else s = visivel.current;
      const kf = suave(clamp01(((estagio?.current ?? 0) - 3) / 0.5)); // já está do lado quando o texto entra
      raiz.current.position.set(
        base[0] + (baseFinal[0] - base[0]) * kf,
        base[1] + (baseFinal[1] - base[1]) * kf,
        0
      );
      // estica e achata de leve ao aparecer (como um brinquedo de vinil quicando)
      const dq = ativo && T > POP ? T - POP : 9;
      const mola2 = Math.sin(dq * 14) * Math.exp(-dq * 5) * 0.09;
      const flutua = ativo && T > POP ? Math.sin((T - POP) * 1.6) * 0.012 * escala * (1 - kf) : 0;
      raiz.current.position.y += flutua;
      const esc = Math.max(0.0001, s) * (escala + (escalaFinal - escala) * kf);
      raiz.current.scale.set(esc * (1 - mola2 * 0.6), esc * (1 + mola2), esc * (1 - mola2 * 0.6));
      raiz.current.rotation.y = volta;
      raiz.current.traverse((o) => { if (o.material && o.material.emissive) o.material.emissiveIntensity = brilho; });
    }

    // 3) gira com o mouse / arrasto
    if (corpo.current) aplicarGiro(corpo.current, arrasto, pointer, t, dt);

    // 4) cabeça de mola: balança quando o boneco gira (e de leve, sozinha)
    if (pescoco.current && corpo.current) {
      const m = mola.current;
      const giro = corpo.current.rotation.y;
      const w = (giro - m.ultimoGiro) / Math.max(dt, 1e-3);
      m.ultimoGiro = giro;
      const K = 70, C = 4.5;
      m.vz += (-K * m.z - C * m.vz - w * 1.6) * dt;
      m.vx += (-K * m.x - C * m.vx) * dt;
      m.z += m.vz * dt;
      m.x += m.vx * dt;
      m.z = THREE.MathUtils.clamp(m.z, -0.45, 0.45);
      m.x = THREE.MathUtils.clamp(m.x, -0.35, 0.35);
      pescoco.current.rotation.z = m.z + Math.sin(t * 1.3) * 0.025;
      pescoco.current.rotation.x = m.x + Math.sin(t * 1.7) * 0.02;
    }

    // 5) depois de aparecer: acena com a mão direita
    const fim = POP + 0.9;
    if (ombroD.current) {
      const w = ativo ? clamp01((T - fim) / 0.35) * (1 - clamp01((T - fim - 1.9) / 0.4)) : 0;
      ombroD.current.rotation.z = 2.45 * w + Math.sin(t * 9) * 0.22 * w;
    }
    if (ativo && T > fim && !montado.current) {
      montado.current = true;
      aoMontar?.();
    }
  });

  const [ox, oy, oz] = OMBRO;
  return (
    <>
      <group ref={raiz} position={base} scale={escala}>
        <group ref={corpo}>
          <primitive object={modelo.f_corpo} />
          <group position={OMBRO}>
            <group ref={ombroD}>
              <primitive object={modelo.f_bracoD} position={[-ox, -oy, -oz]} />
            </group>
          </group>
          {/* pescoço: o pivô da cabeça de mola */}
          <group ref={pescoco} position={PESCOCO}>
            <primitive object={modelo.f_cabeca} position={[0, -PESCOCO[1], 0]} />
          </group>
        </group>
      </group>

      <points ref={estrelas} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={est.pos} count={NE} itemSize={3} />
          <bufferAttribute attach="attributes-color" array={est.cor} count={NE} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.06} vertexColors depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}
