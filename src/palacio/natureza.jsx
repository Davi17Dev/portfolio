// O que é gerado por conta, sem modelo nem imagem pronta: céu, água, grama, poeira. Serve ao computador e ao celular.
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TEMAS } from "./temas.js";
import { angulo, polar } from "./rotas.js";
import { espelhado } from "./reflexo.js";
import { leve } from "./ligado.js";

export const vento = { uT: { value: 0 }, uPe: { value: new THREE.Vector3(0, -99, 0) } };

// no celular cada material já sai com a cor tratada (acabamento.js)
const COMUM = leve ? "\n#include <common>\n" : "", SAIDA = leve ? "\n#include <colorspace_fragment>\n" : "";
// no celular, o degradê do céu é uma conta em vez de uma imagem
const CEU_PRONTO = "mix(vec3(0.55, 0.62, 0.70), vec3(0.13, 0.27, 0.52), pow(d.y, 0.55))";
const CEU_GLSL = `
  ${leve ? "" : "uniform sampler2D uCeu;"} uniform vec3 uSol; uniform float uT;
  float aca(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rui(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(aca(i), aca(i + vec2(1, 0)), f.x), mix(aca(i + vec2(0, 1)), aca(i + vec2(1, 1)), f.x), f.y); }
  float nuv(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < ${leve ? 3 : 5}; i++) { s += a * rui(p); p = p * 2.03 + 17.0; a *= 0.5; } return s${leve ? " * 1.12" : ""}; }
  vec3 ceu(vec3 d) {
    d.y = max(d.y, 0.004); d = normalize(d);
    vec3 c = ${leve ? CEU_PRONTO : "textureLod(uCeu, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(d.y) / 3.1415927 + 0.5), 0.0).rgb"};
    c = mix(c, c * vec3(0.72, 0.86, 1.12), smoothstep(0.0, 0.5, d.y));
    float s = max(dot(d, uSol), 0.0);
    vec2 p = d.xz / (d.y + 0.12) * 1.1 + uT * 0.006;
    float n = smoothstep(0.48, 0.82, nuv(p)) * smoothstep(0.02, 0.22, d.y);
    c = mix(c, vec3(1.15, 1.08, 1.0) * (0.75 + 0.5 * smoothstep(0.75, 0.45, nuv(p + uSol.xz * 0.25))), n * 0.85);
    return c + vec3(1.0, 0.86, 0.62) * (pow(s, 1800.0) * 30.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12);
  }`;

// desenhado por último, no fundo: só gasta onde nada tapa o céu
export function Ceu({ u }) {
  return (
    <mesh frustumCulled={false} renderOrder={9}>
      <boxGeometry args={[2, 2, 2]} />
      <shaderMaterial side={THREE.BackSide} depthWrite={false} uniforms={u} toneMapped={false}
        vertexShader="varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }"
        fragmentShader={`${COMUM} varying vec3 vD; ${CEU_GLSL} void main() { gl_FragColor = vec4(ceu(normalize(vD)), 1.0); ${SAIDA} }`} />
    </mesh>
  );
}

// água: ondas, reflexo do palácio e o fundo de ladrilho visto com a refração de verdade (índice 1,33)
export const materialAgua = (u) => new THREE.ShaderMaterial({
  uniforms: { ...u, ...espelhado, uFundo: { value: 0.75 } },
  vertexShader: "uniform mat4 uRefM; varying vec4 vRef; varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vRef = uRefM * p; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `${COMUM} varying vec4 vRef; varying vec3 vP; uniform sampler2D uRef; uniform float uFundo; ${CEU_GLSL}
    float onda(vec2 p) { return nuv(p * 0.9 + uT * vec2(0.22, 0.13)) + nuv(p * 1.7 - uT * vec2(0.16, 0.25)); }
    void main() {
      vec2 e = vec2(0.03, 0.0); float dist = length(vP - cameraPosition), h = onda(vP.xz);
      vec3 n = normalize(vec3(h - onda(vP.xz + e.xy), 0.22 + dist * 0.02, h - onda(vP.xz + e.yx)));
      vec3 v = normalize(vP - cameraPosition), r = refract(v, n, 1.0 / 1.33);
      vec2 b = vP.xz + r.xz / max(-r.y, 0.2) * uFundo;
      vec2 l = abs(fract(b * 1.6) - 0.5); float junta = smoothstep(0.5 + dist * 0.004, 0.45 - dist * 0.004, max(l.x, l.y));
      vec3 fundo = mix(vec3(0.55, 0.62, 0.58), mix(vec3(0.03, 0.24, 0.27), vec3(0.06, 0.36, 0.36), aca(floor(b * 1.6))), junta);
      float ca = abs(nuv(b * 2.4 + uT * 0.35) - nuv(b * 2.1 - uT * 0.3 + 5.0)); // desenho de luz no fundo
      fundo = (fundo + vec3(0.5, 0.62, 0.45) * pow(1.0 - min(ca * 3.2, 1.0), 7.0)) * exp(-vec3(0.9, 0.22, 0.2) * uFundo / max(-r.y, 0.2));
      vec3 ref = textureLod(uRef, vRef.xy / vRef.w + n.xz * 0.09, 0.0).rgb;
      float f = 0.02 + 0.98 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
      gl_FragColor = vec4(mix(fundo, ref, f) + vec3(1.0, 0.85, 0.6) * pow(max(dot(reflect(v, n), uSol), 0.0), 160.0) * 2.0, 1.0); ${SAIDA}
    }`,
});

// cada fio balança com o vento e se deita para longe de quem passa
export function balancar(s) {
  Object.assign(s.uniforms, vento);
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform vec3 uPe;").replace("#include <begin_vertex>", `#include <begin_vertex>
    vec3 raiz = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float q = position.y * position.y;
    vec2 foge = raiz.xz - uPe.xz; float d = length(foge);
    vec2 dobra = vec2(sin(uT * 1.7 + raiz.x * 0.9 + raiz.z * 0.6), cos(uT * 1.3 + raiz.z * 1.1)) * 0.28 + foge / max(d, 0.05) * 1.6 * smoothstep(0.95, 0.1, d);
    mat3 g = mat3(instanceMatrix); float alt = length(g[1]);
    transformed += (transpose(g) * vec3(dobra.x, -0.35 * dot(dobra, dobra), dobra.y)) * q * alt / vec3(dot(g[0], g[0]), alt * alt, dot(g[2], g[2]));`);
  s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);"); // o verso do fio não escurece
}

// grama: fios instanciados, um lote por canteiro (o que sai da tela nem é enviado). A semente é fixa: o desenho é sempre o mesmo
export function fios(n, sorteia, alto, m, canteiro, largo = 1) {
  const g = new THREE.BufferGeometry(), p = [], ind = [];
  for (const [y, l] of [[0, 0.5], [0.4, 0.42], [0.75, 0.26], [1, 0]]) p.push(-l, y, 0, l, y, 0);
  for (let k = 0; k < 3; k++) ind.push(2 * k, 2 * k + 1, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 2);
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ind);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 0.9 : i % 3 === 2 ? 0.45 : 0)), 3)); // normal para cima: a luz fica macia
  const lotes = {}, o = new THREE.Object3D();
  let s = 7; const ale = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) {
    let q; do q = sorteia(ale); while (!q);
    o.position.set(...q); o.rotation.y = ale() * 6.283; const h = alto * (0.55 + ale() * 0.75); o.scale.set((0.014 + ale() * 0.01) * largo, h, 1); o.updateMatrix();
    (lotes[canteiro(...q)] ??= []).push([o.matrix.clone(), new THREE.Color().setHSL(0.22 + ale() * 0.07, 0.5 + ale() * 0.15, 0.2 + ale() * 0.13)]);
  }
  return Object.values(lotes).map((l) => {
    const im = new THREE.InstancedMesh(g, m, l.length);
    l.forEach(([mat, cor], k) => { im.setMatrixAt(k, mat); im.setColorAt(k, cor); });
    im.receiveShadow = true; im.layers.set(1); im.computeBoundingSphere(); im.boundingSphere.radius += 0.3;
    return im;
  });
}

// poeira, pólen, brasas: uma nuvem só que acompanha a câmera; cor, brilho e subida mudam com o lugar
const POEIRA = leve ? 200 : 700, CAIXA = new THREE.Vector3(16, 7, 16);
export function Poeira({ tema }) {
  const u = useMemo(() => ({ uT: vento.uT, uCor: { value: new THREE.Color() }, uForca: { value: 0 }, uSobe: { value: 0 }, uAlt: { value: 900 }, uCaixa: { value: CAIXA } }), []);
  const pos = useMemo(() => { const a = new Float32Array(POEIRA * 3); let s = 11; for (let k = 0; k < a.length; k++) a[k] = (s = (s * 16807) % 2147483647) / 2147483647; return a; }, []);
  const subida = useRef(0);
  useFrame(({ size, viewport }, dt) => {
    const [cor, forca, sobe] = TEMAS[tema].po, k = 1 - Math.exp(-dt * 3);
    u.uCor.value.lerp(cor, k); u.uForca.value += (forca - u.uForca.value) * k;
    subida.current += dt * sobe; u.uSobe.value = subida.current; u.uAlt.value = size.height * viewport.dpr;
  });
  return (
    <points frustumCulled={false} layers={1} renderOrder={5}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} count={POEIRA} array={pos} itemSize={3} /></bufferGeometry>
      <shaderMaterial uniforms={u} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`uniform float uT, uSobe, uAlt; uniform vec3 uCaixa; varying float vA;
          void main() {
            vec3 deriva = vec3(sin(uT * 0.13 + position.y * 40.0) * 0.6, uSobe + sin(uT * 0.21 + position.x * 30.0) * 0.25, cos(uT * 0.11 + position.x * 50.0) * 0.6);
            vec3 q = fract(position + (deriva - cameraPosition) / uCaixa) - 0.5, p = q * uCaixa + cameraPosition;
            vA = smoothstep(0.5, 0.3, max(abs(q.x), max(abs(q.y), abs(q.z)))) * (0.45 + 0.55 * sin(uT * (0.6 + position.z) + position.x * 90.0)) * step(0.0, p.y);
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
            vA *= smoothstep(0.4, 1.6, gl_Position.w); gl_PointSize = clamp((0.012 + 0.018 * position.z) * uAlt / gl_Position.w, 1.5, 26.0);
          }`}
        fragmentShader="uniform vec3 uCor; uniform float uForca; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uCor * uForca * 1.6, max(vA, 0.0) * smoothstep(0.5, 0.05, d)); }" />
    </points>
  );
}

// ---------- onde a grama nasce ----------
export function gramado(pontos, m, { estufa, jardim, largo }) {
  const eixo = angulo(pontos.obra_1), pedras = Object.entries(pontos).filter(([n]) => n.startsWith("bate_1_")).map(([, p]) => p), v = new THREE.Vector3();
  return {
    estufa: fios(estufa, (a) => { // só onde não há móvel
      polar(16.6 + Math.sqrt(a()) * 10.9, eixo + (a() - 0.5) * 0.62, 0, v);
      return pedras.some((p) => p.raio > 0.55 && Math.hypot(p.x - v.x, p.z - v.z) < p.raio * 0.85) ? null : [v.x, 0, v.z];
    }, 0.17, m, () => 0, largo),
    jardim: fios(jardim, (a) => {
      const x = 3.7 + a() ** 1.7 * 27.3, // mais denso perto do caminho
        z = 28.4 + a() * 30.6;
      return x > 6.8 && x < 14.2 && z > 31.8 && z < 54.2 ? null : [a() < 0.5 ? -x : x, -0.6, z];
    }, 0.26, m, (x, _, z) => (x > 0) + 2 * Math.floor((z - 28.4) / 10.3), largo),
  };
}

// ---------- ciprestes de longe: um retrato da árvore que gira para quem olha (billboard impostor) ----------
// lugares e alturas iguais aos do gerador do modelo; na imagem a árvore ocupa 3,6 x 8 m
export function ciprestes(mapa) {
  mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 4;
  const lugares = [];
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) lugares.push([s * 19, 54 - k * 5.5, 1, k], [s * 26, 51 - k * 5.5, 0.75, k + 1]);
  const m = new THREE.MeshBasicMaterial({ map: mapa, alphaTest: 0.5, color: new THREE.Color(1.6, 1.6, 1.6) }), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.6, 8).translate(0, 4, 0), m, lugares.length), o = new THREE.Matrix4();
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
    vec3 raiz = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 para = normalize(cameraPosition.xz - raiz.xz);
    transformed = vec3(position.x * para.y, position.y, -position.x * para.x);`); };
  lugares.forEach(([x, z, e, k], n) => im.setMatrixAt(n, o.makeScale(e * (0.94 + 0.03 * k), e, e * (0.94 + 0.03 * k)).setPosition(x, -0.6, z)));
  im.computeBoundingSphere();
  return im;
}
