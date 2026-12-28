// O boneco do jogo (o Lego do Davi, que tem pernas e braços soltos) e os controles de teclado, mouse e toque.
import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { olharJogo } from "./jogo.js";
import { reduz } from "./Camera.jsx";
import { leve } from "./ligado.js";

const LEGO = "./modelos/lego-davi.glb"; // não importar de cena/modelo.js: ele carrega os dois bonecos na hora
export const ESCALA = 0.4; // 3,75 unidades de altura -> 1,5 m
// peças juntadas em cinco, cada uma com o seu pivô (unidades do boneco, pé em y = 0)
const PARTES = [
  [["quadril", "tronco", "pescoco", "cabeca", "cabelo"], [0, 0, 0], 0], [["pernaE", "peE"], [-0.35, 0.8, -0.05], 1], [["pernaD", "peD"], [0.3, 0.8, -0.05], -1],
  [["bracoE", "maoE"], [-0.7, 2.18, 0], -1], [["bracoD", "maoD"], [0.66, 2.18, 0], 1],
];
export function useLego() {
  const { nodes, materials } = useGLTF(LEGO);
  return useMemo(() => ({
    material: Object.values(materials)[0],
    partes: PARTES.map(([nomes, p, sinal]) => ({ p, sinal, geo: mergeGeometries(nomes.map((n) => nodes[n].geometry)).translate(-p[0], -p[1], -p[2]) })),
  }), [nodes, materials]);
}

export function Boneco({ api, onPronto }) {
  const lego = useLego(), grupo = useRef(null);
  useEffect(() => { onPronto(); }, [onPronto]);
  useFrame(() => {
    const j = api.current.jogo, g = grupo.current;
    g.visible = !!j && j.foto < 0 && j.d > 1;
    if (!g.visible) return;
    g.position.set(j.x, 0, j.z);
    g.rotation.y = Math.PI - j.corpo;
    const passo = j.andando && !reduz ? Math.sin(j.passada) * 0.6 : 0;
    for (let k = 1; k < 5; k++) g.children[k].rotation.x += (passo * PARTES[k][2] * (k > 2 ? 0.8 : 1) - g.children[k].rotation.x) * 0.35;
  });
  return <group ref={grupo} scale={ESCALA} visible={false}>{lego.partes.map((x, k) => <mesh castShadow receiveShadow key={k} geometry={x.geo} material={lego.material} position={x.p} />)}
    {leve && <mesh position-y={0.03} rotation-x={-Math.PI / 2}><circleGeometry args={[1.1, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.35} depthWrite={false} /></mesh>}
  </group>;
}

// arrastar na cena gira o olhar; as teclas valem na página toda enquanto o jogo está aberto
export function Controles({ api, onFoto, onEsc }) {
  const gl = useThree((s) => s.gl);
  const acoes = useRef(null);
  acoes.current = { onFoto, onEsc };
  useEffect(() => {
    const el = gl.domElement, j = () => api.current.jogo;
    let dedo = null, x = 0, y = 0;
    const desce = (e) => { if (dedo === null) { dedo = e.pointerId; x = e.clientX; y = e.clientY; } };
    const move = (e) => { if (e.pointerId !== dedo || !j()) return; if (j().foto < 0) olharJogo(j(), e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; };
    const sobe = (e) => { if (e.pointerId === dedo) dedo = null; };
    const tecla = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") return acoes.current.onEsc();
      if (!j() || j().foto >= 0) return;
      if (e.code === "KeyE" && !e.repeat) acoes.current.onFoto();
      if (e.code.startsWith("Arrow") || (e.code === "Space" && e.target === document.body)) e.preventDefault(); // a página não rola
      j().teclas.add(e.code);
    };
    const solta = (e) => j()?.teclas.delete(e.code), larga = () => { j()?.teclas.clear(); dedo = null; };
    const raiz = document.documentElement, antes = [raiz.style.overflow, el.style.touchAction];
    raiz.style.overflow = "hidden"; el.style.touchAction = "none";
    el.addEventListener("pointerdown", desce);
    const ouve = [["pointermove", move], ["pointerup", sobe], ["pointercancel", sobe], ["keydown", tecla], ["keyup", solta], ["blur", larga]];
    ouve.forEach(([n, f]) => addEventListener(n, f));
    return () => {
      [raiz.style.overflow, el.style.touchAction] = antes;
      el.removeEventListener("pointerdown", desce);
      ouve.forEach(([n, f]) => removeEventListener(n, f));
    };
  }, [gl, api]);
  return null;
}

// direcional do celular
export function Direcional({ api }) {
  const pino = useRef(null);
  const puxa = (e) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1;
    const t = Math.max(1, Math.hypot(x, y)); x /= t; y /= t;
    const j = api.current.jogo;
    if (j) { j.joyX = x; j.joyY = -y; }
    pino.current.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
  };
  const solta = () => { const j = api.current.jogo; if (j) j.joyX = j.joyY = 0; pino.current.style.transform = ""; };
  return <div className="pal-direcional" aria-hidden="true" onPointerDown={puxa} onPointerMove={puxa} onPointerUp={solta} onPointerCancel={solta} onLostPointerCapture={solta}><i ref={pino} /></div>;
}
