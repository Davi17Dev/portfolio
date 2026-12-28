// O que o site põe dentro do modelo: fotos, nomes nas portas, luz de cada quarto, o que se mexe, e os bonecos, a lâmpada e os logos do quarto 5.
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { P as PASTA } from "../dados/projetos.js";
import { FOTOS } from "../dados/fotos.js";
import { ICONES } from "../cena/icones.js";
import { DIST, angulo, polar, raioParede } from "./rotas.js";
import { MOLDURA, arrumar } from "./parede.js";
import { useLego } from "./Jogo.jsx";
import { reduz } from "./Camera.jsx";

// ---------- fotos ----------
const celular = matchMedia("(max-width: 759px)").matches;
const NA_PAREDE = celular ? 768 : 1024, ABERTA = celular ? 1024 : 1600; // maior lado das texturas: a memória é o limite do celular

let fila = Promise.resolve(); // uma por vez, decodificada fora da linha principal
const carregar = (src, lado, gl, vale) => (fila = fila.then(async () => {
  if (!vale()) return null;
  try {
    const r = await fetch(PASTA + src);
    if (!r.ok) throw new Error(r.status);
    let img = await createImageBitmap(await r.blob(), { imageOrientation: "flipY" });
    const f = lado / Math.max(img.width, img.height);
    if (f < 1) { const menor = await createImageBitmap(img, { resizeWidth: Math.round(img.width * f), resizeHeight: Math.round(img.height * f), resizeQuality: "high" }); img.close(); img = menor; }
    const tex = new THREE.Texture(img);
    tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
    tex.addEventListener("dispose", () => img.close());
    gl.initTexture(tex);
    return tex;
  } catch (e) { console.warn("Foto não carregou:", src, e); return null; }
}));
const medir = (f) => new Promise((ok) => { const i = new Image(); i.onload = () => ok({ ...f, prop: i.naturalWidth / i.naturalHeight }); i.onerror = () => ok(null); i.src = PASTA + f.src; });

// cursor de clique e realce enquanto o mouse está em cima
function useRealce(ativa) {
  const [sobre, setSobre] = useState(false);
  const gl = useThree((s) => s.gl), realce = sobre && ativa;
  useEffect(() => {
    if (!realce) return;
    gl.domElement.style.cursor = "pointer";
    return () => { gl.domElement.style.cursor = ""; };
  }, [realce, gl]);
  return [realce, { onPointerOver: () => setSobre(true), onPointerOut: () => setSobre(false) }];
}

function Quadro({ q, ativa, aberta, onAbrir }) {
  const [realce, mouse] = useRealce(ativa);
  const gl = useThree((s) => s.gl), [tex, setTex] = useState(null), atual = useRef(null);
  const lado = aberta ? ABERTA : NA_PAREDE;
  useEffect(() => {
    let vivo = true;
    const troca = setTimeout(() => carregar(q.src, lado, gl, () => vivo).then((t) => {
      if (!t) return;
      if (!vivo) return t.dispose();
      atual.current?.dispose(); atual.current = t; setTex(t);
    }), atual.current ? 700 : 0); // só troca de tamanho quando a pessoa para na foto
    return () => { vivo = false; clearTimeout(troca); };
  }, [q.src, lado, gl]);
  useEffect(() => () => { atual.current?.dispose(); atual.current = null; }, []);
  return (
    <group position={polar(q.raio, q.ang, q.y)} rotation-y={-q.ang} {...mouse} onClick={(e) => { e.stopPropagation(); if (ativa && e.delta < 8) onAbrir(); }}>
      <mesh><boxGeometry args={[q.w + 2 * MOLDURA, q.h + 2 * MOLDURA, 0.08]} /><meshStandardMaterial color={realce ? "#d9fd19" : "#141414"} roughness={0.6} /></mesh>
      {tex && <mesh position-z={0.05}><planeGeometry args={[q.w, q.h]} /><meshBasicMaterial map={tex} toneMapped={false} fog={false} /></mesh>}
    </group>
  );
}

// a parede de um projeto. Longe dela, só a foto principal fica na memória (é a que se vê do salão)
export function Obra({ p, i, pontos, quadros, onQuadros, perto, ativa, foto, api }) {
  useEffect(() => {
    let vivo = true;
    Promise.all(FOTOS[p.nome].map(medir)).then((fs) => {
      const prontas = fs.filter(Boolean); // a parede se arruma com as que existem
      if (!vivo || !prontas.length) return;
      const R = raioParede(pontos, i), eixo = angulo(pontos[`obra_${i + 1}`]);
      onQuadros(i, arrumar(prontas.map((f) => f.prop)).map((q, k) => ({
        ...prontas[k], ...q, ang: eixo + q.x / R,
        raio: Math.sqrt((R - 0.1) ** 2 - (q.w / 2 + MOLDURA) ** 2) - 0.05, // quadro largo sai um pouco mais, para as pontas não entrarem na curva
      })));
    });
    return () => { vivo = false; };
  }, [p, pontos, i, onQuadros]);
  return quadros?.map((q, k) => (perto || k === 0) && <Quadro key={q.src} q={q} ativa={ativa && foto !== k} aberta={foto === k} onAbrir={() => api.current.abrir(i, k)} />) ?? null;
}

// ---------- nomes ----------
function useNome(nome, fontes) {
  return useMemo(() => {
    const tela = document.createElement("canvas"); tela.width = 1024; tela.height = 192;
    const x = tela.getContext("2d");
    x.fillStyle = "#141414"; x.fillRect(0, 0, 1024, 192);
    x.fillStyle = "#f5f5f2"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = '112px "Instrument Serif", serif';
    x.fillText(nome, 512, 100, 960);
    const t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [nome, fontes]);
}
// porta clicável no salão, com o nome em cima, e as placas nas portas dos quartos vizinhos
export function Porta({ p, i, pontos, fontes, ativa, comPlacas, api }) {
  const [realce, mouse] = useRealce(ativa);
  const a = angulo(pontos[`porta_${i + 1}`]), nome = useNome(p.nome, fontes);
  const placas = [-1, 1].filter((s) => i + s >= 0 && i + s < 5).map((s) => { // s: lado em que fica o quarto de quem lê
    const d = a + (s * 19 * Math.PI) / 180;
    return { s, pos: polar(raioParede(pontos, i) - DIST, d, 4.75).add(new THREE.Vector3(Math.cos(d), 0, Math.sin(d)).multiplyScalar(s * 0.3)), giro: Math.atan2(s * Math.cos(d), s * Math.sin(d)) };
  });
  return (
    <>
      <mesh position={polar(9.9, a, 2.5)} rotation-y={-a} {...mouse} visible={ativa}
        onClick={(e) => { e.stopPropagation(); if (ativa && e.delta < 8) api.current.ir(i); }}>
        <planeGeometry args={[4, 5]} />
        <meshBasicMaterial color="#d9fd19" transparent opacity={0.35} visible={realce} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* encostado na parede curva: virado para a câmera, as pontas entravam nela */}
      <mesh position={polar(9.83, a, 5.7)} rotation-y={-a}><planeGeometry args={[3.4, 0.64]} /><meshBasicMaterial map={nome} toneMapped={false} fog={false} /></mesh>
      {comPlacas && placas.map(({ s, pos, giro }) => <mesh key={s} position={pos} rotation-y={giro}><planeGeometry args={[2.6, 0.49]} /><meshBasicMaterial map={nome} toneMapped={false} fog={false} /></mesh>)}
    </>
  );
}

// ---------- luz e movimento ----------
// luz de destaque (uma só, muda de cor e lugar) e luz geral de cada quarto; o último é o salão
const TEMAS = [["#ffe2a0", 70, 1.9, "#fdf6dc"], ["#8f7bff", 110, 1.25, "#c9ccff"], ["#ffe6dc", 45, 1.95, "#fff3f0"], ["#ff9a3c", 150, 1.15, "#ffdcb4"], ["#ffffff", 30, 1.9, "#ffffff"], ["#fff2e0", 0, 1.9, "#fff2e0"]]
  .map(([cor, forca, geral, ceu]) => ({ cor: new THREE.Color(cor), forca, geral, ceu: new THREE.Color(ceu) }));
export function Tema({ cena, pontos, atual }) {
  const luz = useRef(null), geral = useRef(null);
  const o = useMemo(() => {
    const n = (nome) => cena.getObjectByName(nome);
    const r = { bichos: ["bicho_vaca", "bicho_porco", "bicho_galinha"].map(n), barras: [1, 2, 3, 4, 5].map((k) => n("barra_" + k)), planetas: [n("planeta_1"), n("planeta_2")], cadeira: n("cadeira_1"), chamas: [n("chama_1"), n("chama_2")] };
    r.quartos = [1, 2, 3, 4, 5].map((k) => n("quarto_" + k));
    r.moveis = [r.bichos, [...r.barras, ...r.planetas], [r.cadeira], r.chamas, []];
    r.bichos.forEach((b) => b.rotation.reorder("YXZ"));
    r.giro0 = r.cadeira.rotation.y;
    r.lugares = [0, 1, 2, 3, 4].map((i) => polar(20.5, angulo(pontos[`obra_${i + 1}`]), 5.2));
    return r;
  }, [cena, pontos]);
  // menos chamadas de desenho: o que se mexe só aparece no quarto e nos vizinhos
  useEffect(() => { o.moveis.forEach((l, n) => l.forEach((x) => { x.visible = atual >= 0 && Math.abs(n - atual) < 2; })); }, [o, atual]);
  useFrame(({ clock, camera }, dt) => {
    for (let n = 0; n < 5; n++) o.quartos[n].visible = n === 2 || camera.position.z < 22; // de fora, pela entrada, só se vê o do meio
    const i = atual, T = TEMAS[i < 0 ? 5 : i], k = 1 - Math.exp(-dt * 4), t = clock.elapsedTime;
    if (i >= 0) luz.current.position.lerp(o.lugares[i], k);
    luz.current.color.lerp(T.cor, k); luz.current.intensity += (T.forca - luz.current.intensity) * k;
    geral.current.color.lerp(T.ceu, k); geral.current.intensity += (T.geral - geral.current.intensity) * k;
    if (reduz) return;
    if (i === 0) for (let n = 0; n < 3; n++) o.bichos[n].rotation.z = Math.sin(t * (1.6 + n * 0.5) + n) * 0.09;
    else if (i === 1) {
      for (let n = 0; n < 5; n++) o.barras[n].scale.y = 0.72 + 0.28 * Math.sin(t * 1.3 + n * 1.1);
      o.planetas[0].rotateY(dt * 0.25); o.planetas[1].rotateY(dt * 0.15);
    } else if (i === 2) o.cadeira.rotation.y = o.giro0 + Math.sin(t * 0.5) * 1.1;
    else if (i === 3) for (let n = 0; n < 2; n++) { const f = Math.sin(t * 11 + n * 2) * 0.09 + Math.sin(t * 17.3 + n) * 0.07; o.chamas[n].scale.set(1 - f * 0.5, 1 + f, 1 - f * 0.5); }
  });
  return (
    <>
      <hemisphereLight ref={geral} args={["#fff2e0", "#857a6e", 1.9]} />
      <pointLight ref={luz} position={[0, 5, 0]} intensity={0} decay={2} distance={15} />
    </>
  );
}

// ---------- quarto 5 ----------
const LOGOS = [["react", -3.6, 24.6, 6.35], ["threedotjs", -1.7, 25, 6.5], ["javascript", 1.7, 25, 6.4], ["blender", 3.6, 24.6, 6.35], ["gsap", -6.2, 24.6, 4.2], ["php", 6.3, 24.4, 4.3], ["python", -5.6, 21.8, 3], ["mysql", 5.7, 21.6, 3.2]];
// logo do SVG (24 x 24) com relevo; sem o chanfro do de cena/Linguagens.jsx, que pesa quatro vezes mais
const relevo = (d) => {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return new THREE.ExtrudeGeometry(paths.flatMap((x) => SVGLoader.createShapes(x)), { depth: 3, bevelEnabled: false, curveSegments: 5 }).center();
};
function Logos({ eixo, atual }) {
  const grupo = useRef(null);
  const itens = useMemo(() => LOGOS.map(([slug, x, r, y]) => {
    const { d, cor } = ICONES.find((c) => c.slug === slug);
    return { slug, cor, y, geo: relevo(d), pos: polar(Math.hypot(x, r), eixo + Math.atan2(x, r), y), giro: -eixo };
  }), [eixo]);
  useEffect(() => () => itens.forEach((it) => it.geo.dispose()), [itens]);
  useFrame(({ clock }) => {
    if (atual !== 4 || reduz) return;
    const t = clock.elapsedTime;
    grupo.current.children.forEach((m, n) => { m.position.y = itens[n].y + Math.sin(t * 0.9 + n * 1.7) * 0.12; m.rotation.y = itens[n].giro + Math.sin(t * 0.6 + n) * 0.5; });
  });
  return <group ref={grupo}>{itens.map((it) => <mesh key={it.slug} geometry={it.geo} position={it.pos} rotation-y={it.giro} scale={[0.036, -0.036, 0.036]}><meshStandardMaterial color={it.cor} roughness={0.4} side={THREE.DoubleSide} /></mesh>)}</group>;
}
function Lampada({ pos }) {
  const { nodes } = useGLTF("./modelos/lampada.glb");
  // só o soquete do modelo: o vidro dele refrata (desenharia a cena duas vezes) e, com a rosca, pesa 20 mil triângulos
  return (
    <group position={[pos.x, pos.y - 0.3, pos.z]} scale={5}>
      <mesh geometry={nodes.soquete.geometry} material={nodes.soquete.material} />
      <mesh position-y={-0.09} scale={[1, 1.25, 1]}><sphereGeometry args={[0.048, 20, 14]} /><meshBasicMaterial color="#ffedb0" toneMapped={false} /></mesh>
    </group>
  );
}
function Funko({ pos, giro }) {
  const { scene } = useGLTF("./modelos/funko-davi.glb");
  return <primitive object={scene} position={pos} rotation-y={giro} scale={0.2} />;
}
function LegoParado({ pos, giro }) {
  const lego = useLego();
  return <group position={pos} rotation-y={giro} scale={0.21}>{lego.partes.map((x, k) => <mesh key={k} geometry={x.geo} material={lego.material} position={x.p} />)}</group>;
}
export function Enfeites({ pontos, perto, atual, noJogo }) { // no jogo, o Lego desce do pedestal para andar
  const eixo = angulo(pontos.obra_5), [entrou, setEntrou] = useState(false);
  useEffect(() => { if (atual === 4) setEntrou(true); }, [atual]);
  if (!perto) return null;
  return (
    <>
      <Logos eixo={eixo} atual={atual} />
      <Suspense fallback={null}><Lampada pos={pontos.lampada} /></Suspense>
      <Suspense fallback={null}><Funko pos={pontos.funko} giro={-eixo} /></Suspense>
      {entrou && !noJogo && <Suspense fallback={null}><LegoParado pos={pontos.lego} giro={-eixo} /></Suspense>}
    </>
  );
}
