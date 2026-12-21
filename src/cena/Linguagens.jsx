import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { ICONES } from "./icones.js";
import { VERDES } from "./paleta.js";

/**
 * As linguagens que o Davi usa, como logos 3D em arco em volta da cabeça dele (na foto).
 * Clicar e arrastar gira o logo; ele fica do jeito que a pessoa deixou.
 * Rolando a página, eles se dissolvem (com uma borda lima) antes do Davi 2D.
 * area: { x, y, altura } da foto, em unidades da cena.  bruto: ref do scroll "bruto" (0 = topo).
 */

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);

// logo do SVG (24 x 24) → peça com relevo, centrada na origem
export function geometria(d) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const dados = new SVGLoader().parse(svg);
  const formas = dados.paths.flatMap((p) => SVGLoader.createShapes(p));
  const g = new THREE.ExtrudeGeometry(formas, { depth: 2.6, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.22, bevelSegments: 2, curveSegments: 8 });
  g.center();
  g.computeVertexNormals();
  return g;
}

// cores escuras demais somem no fundo preto: clareia um pouco
function corVisivel(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  if (hsl.l < 0.45) c.setHSL(hsl.h, hsl.s, 0.45);
  return c;
}

// material da marca com o efeito de dissolver (ruído 3D + borda lima)
function material(hex) {
  const m = new THREE.MeshStandardMaterial({ color: corVisivel(hex), roughness: 0.32, metalness: 0.15 });
  m.userData.dis = { value: 0 };
  m.userData.borda = { value: new THREE.Color(VERDES.lima) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDis = m.userData.dis;
    sh.uniforms.uBorda = m.userData.borda;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vLocal;
uniform float uDis;
uniform vec3 uBorda;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
float n = ruido(vLocal * 0.45) * 0.7 + ruido(vLocal * 1.3) * 0.3;
if (n < uDis) discard;
float borda = (1.0 - smoothstep(uDis, uDis + 0.07, n)) * step(0.001, uDis);
gl_FragColor.rgb = mix(gl_FragColor.rgb, uBorda * 2.2, borda);`
      );
  };
  return m;
}

export default function Linguagens({ area, bruto, deitada }) {
  const grupo = useRef();
  const pecas = useRef([]);
  const [foco, setFoco] = useState(-1);
  const itens = useMemo(() => ICONES.map((ic) => ({ ...ic, geo: geometria(ic.d), mat: material(ic.cor) })), []);
  useEffect(() => () => itens.forEach((i) => { i.geo.dispose(); i.mat.dispose(); }), [itens]);

  // giro de cada logo: o que a pessoa fez fica (sem voltar sozinho)
  const giro = useRef(ICONES.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, mexeu: false })));
  const arrasto = useRef({ i: -1, x: 0, y: 0 });
  const inicio = useRef(-1);

  useEffect(() => {
    const mexe = (e) => {
      const a = arrasto.current;
      if (a.i < 0) return;
      const g = giro.current[a.i];
      const dx = e.clientX - a.x, dy = e.clientY - a.y;
      a.x = e.clientX; a.y = e.clientY;
      g.vy = dx * 0.014; g.vx = dy * 0.014;
      g.y += g.vy; g.x += g.vx;
    };
    const solta = () => {
      if (arrasto.current.i < 0) return;
      arrasto.current.i = -1;
      document.body.classList.remove("girando-icone");
      document.body.style.cursor = "";
    };
    addEventListener("pointermove", mexe);
    addEventListener("pointerup", solta);
    addEventListener("pointercancel", solta);
    return () => {
      solta();
      removeEventListener("pointermove", mexe);
      removeEventListener("pointerup", solta);
      removeEventListener("pointercancel", solta);
    };
  }, []);

  // arco em volta da cabeça (a cabeça fica no alto da foto)
  const H = area.altura;
  const cabeca = { x: area.x + H * 0.012, y: area.y + H * 0.13 };
  const R = H * (deitada ? 0.3 : 0.31);
  const tam = H * (deitada ? 0.085 : 0.1);
  const n = itens.length;
  const lugares = itens.map((_, i) => {
    const ang = THREE.MathUtils.degToRad(168 - (156 * i) / (n - 1));
    return [cabeca.x + Math.cos(ang) * R, cabeca.y + Math.sin(ang) * R * 0.92];
  });

  useFrame((state, dtBruto) => {
    const dt = Math.min(dtBruto, 0.1);
    const t = state.clock.elapsedTime;
    if (inicio.current < 0) inicio.current = t;
    const T = t - inicio.current;
    let algum = false;
    itens.forEach((it, i) => {
      const m = pecas.current[i];
      if (!m) return;
      const g = giro.current[i];
      const preso = arrasto.current.i === i;
      if (!preso) {
        // embalo depois de soltar
        g.y += g.vy; g.x += g.vx;
        g.vy *= Math.pow(0.93, dt * 60); g.vx *= Math.pow(0.93, dt * 60);

      }
      // entrada: um por um, crescendo
      const entra = suave(clamp01((T - 0.9 - i * 0.08) / 0.5));
      // saída: rolando para baixo eles se dissolvem, um depois do outro (volta se rolar para cima)
      const dis = clamp01((bruto.current - 0.06 - i * 0.03) / 0.18); // some antes da foto virar partículas
      it.mat.userData.dis.value = dis * 1.05;
      if (dis < 1) algum = true;
      const alvoEsc = tam * entra * (foco === i ? 1.18 : 1) * (1 - dis * 0.15);
      const esc = THREE.MathUtils.lerp(m.scale.x, alvoEsc / 24, Math.min(1, dt * 10)) || alvoEsc / 24;
      m.scale.setScalar(esc);
      const [x, y] = lugares[i];
      m.position.set(x, y + Math.sin(t * 1.1 + i * 0.9) * H * 0.008 + dis * H * 0.05, 0.4);
      // quem ainda não foi mexido balança de leve, sempre de frente; depois de mexido, fica como a pessoa deixou
      const balanco = g.mexeu ? 0 : Math.sin(t * 0.7 + i * 1.3) * 0.45;
      g.bal = balanco;
      m.rotation.set(Math.PI + g.x, g.y + balanco, 0); // π em x: o SVG tem o y para baixo
    });
    if (grupo.current) grupo.current.visible = algum; // depois de sumir, não atrapalha as outras cenas
  });

  const pegar = (i) => (e) => {
    e.stopPropagation();
    arrasto.current = { i, x: e.clientX, y: e.clientY };
    const g = giro.current[i];
    if (!g.mexeu) g.y += g.bal || 0; // continua de onde o balanço estava (sem pulo)
    g.mexeu = true; g.vx = g.vy = 0;
    document.body.classList.add("girando-icone");
    document.body.style.cursor = "grabbing";
  };

  return (
    <group ref={grupo}>
      {itens.map((it, i) => (
        <mesh
          key={it.slug}
          ref={(el) => (pecas.current[i] = el)}
          geometry={it.geo}
          material={it.mat}
          scale={0.0001}
          onPointerDown={pegar(i)}
          onPointerOver={(e) => { e.stopPropagation(); setFoco(i); if (arrasto.current.i < 0) document.body.style.cursor = "grab"; }}
          onPointerOut={() => { setFoco((f) => (f === i ? -1 : f)); if (arrasto.current.i < 0) document.body.style.cursor = ""; }}
        />
      ))}
      {/* o nome da linguagem aparece em cima do logo quando o mouse passa */}
      {foco >= 0 && (
        <Html center position={[lugares[foco][0], lugares[foco][1] + tam * 0.95, 0.4]} style={{ pointerEvents: "none" }} zIndexRange={[20, 10]}>
          <span className="rotulo-lingua mono">{itens[foco].nome}</span>
        </Html>
      )}
    </group>
  );
}
