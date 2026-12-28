// Céu, sol, luz de cada quarto, reflexo no piso, água, grama e poeira no ar.
import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { angulo, polar } from "./rotas.js";
import { espelhado, remendar, vento, vestir } from "./materiais.js";
import { ligado } from "./ligado.js";
import { reduz } from "./Camera.jsx";

export const SOL = new THREE.Vector3(20, 42, 18); // o mesmo de texturas/ceu.hdr
const SOL_N = SOL.clone().normalize(), COR_SOL = new THREE.Color("#ffe2b8");

// luz de cada lugar; o último é o salão e o lado de fora. alto = luz do teto com sombra; fita = as duas perto das fotos;
// pontos = lâmpadas que existem no quarto [lado, distância, altura, cor, força]; geral = luz do céu e do ambiente
export const TEMAS = [
  { alto: ["#fff0c8", 40], fita: ["#ffeebb", 7], geral: 0.35, ceu: 0.55, po: ["#fff3b0", 0.5, 0.05], nevoa: 0.07, cor: [1.03, 1.03, 0.95], sat: 1.12, pontos: [] },
  { alto: ["#8f9bff", 75], fita: ["#8a7bff", 9], geral: 0.1, ceu: 0.12, po: ["#9fdcff", 0.9, 0.03], nevoa: 0.22, cor: [0.94, 0.98, 1.1], sat: 1.15, pontos: [[0, 22.6, 1.7, "#a48cff", 6], [5.6, 22.6, 1.6, "#4fd8ff", 9]] },
  { alto: ["#fff0e6", 62], fita: ["#ffe9da", 6], geral: 0.5, ceu: 0.42, po: ["#ffe3ea", 0.35, 0.02], nevoa: 0.035, cor: [1.03, 0.98, 1], sat: 1.05, pontos: [[-6.6, 21.4, 2.3, "#ffe2c0", 10], [6.6, 21.4, 2.3, "#ffe2c0", 10]] },
  { alto: ["#ffcf9a", 48], fita: ["#ffb870", 4], geral: 0.16, ceu: 0.12, po: ["#ff8a30", 1.1, 0.32], nevoa: 0.16, cor: [1.04, 1, 0.95], sat: 1.1, pontos: [[-5.7, 26.4, 3.9, "#ff9a4a", 15], [5.7, 26.4, 3.9, "#ff9a4a", 15]], fogo: true },
  { alto: ["#ffffff", 58], fita: ["#fbffe6", 4], geral: 0.42, ceu: 0.36, po: ["#ffffff", 0.25, 0.02], nevoa: 0.025, cor: [1, 1, 1.01], sat: 1.05, pontos: [[0, 24.7, 5.9, "#ffe9a8", 9], [-5, 21.8, 1.8, "#d9fd19", 2]] },
  { alto: ["#ffd9a0", 420], fita: ["#ffd9a0", 0], geral: 0.5, ceu: 0.26, po: ["#ffe6bd", 0.6, 0.04], nevoa: 0.17, cor: [1.04, 1, 0.95], sat: 1.08, pontos: [[0, 0, 5.1, "#ffc478", 150]] },
].map((t) => ({ ...t, alto: [new THREE.Color(t.alto[0]), t.alto[1]], fita: [new THREE.Color(t.fita[0]), t.fita[1]], po: [new THREE.Color(t.po[0]), t.po[1], t.po[2]], cor: new THREE.Vector3(...t.cor), pontos: t.pontos.map(([x, r, y, c, f]) => [x, r, y, new THREE.Color(c), f]) }));

const CEU_GLSL = `
  uniform sampler2D uCeu; uniform vec3 uSol; uniform float uT;
  float aca(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rui(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(aca(i), aca(i + vec2(1, 0)), f.x), mix(aca(i + vec2(0, 1)), aca(i + vec2(1, 1)), f.x), f.y); }
  float nuv(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * rui(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
  vec3 ceu(vec3 d) {
    d.y = max(d.y, 0.004); d = normalize(d);
    vec3 c = textureLod(uCeu, vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(d.y) / 3.1415927 + 0.5), 0.0).rgb;
    c = mix(c, c * vec3(0.72, 0.86, 1.12), smoothstep(0.0, 0.5, d.y));
    float s = max(dot(d, uSol), 0.0);
    vec2 p = d.xz / (d.y + 0.12) * 1.1 + uT * 0.006;
    float n = smoothstep(0.48, 0.82, nuv(p)) * smoothstep(0.02, 0.22, d.y);
    c = mix(c, vec3(1.15, 1.08, 1.0) * (0.75 + 0.5 * smoothstep(0.75, 0.45, nuv(p + uSol.xz * 0.25))), n * 0.85);
    return c + vec3(1.0, 0.86, 0.62) * (pow(s, 1800.0) * 30.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12);
  }`;

function useCeu() {
  const hdr = useLoader(RGBELoader, "./texturas/ceu.hdr"), { gl, scene } = useThree();
  const u = useMemo(() => { hdr.mapping = THREE.EquirectangularReflectionMapping; return { uCeu: { value: hdr }, uSol: { value: SOL_N }, uT: vento.uT }; }, [hdr]);
  useEffect(() => {
    const p = new THREE.PMREMGenerator(gl), rt = p.fromEquirectangular(hdr);
    scene.environment = rt.texture;
    return () => { scene.environment = null; rt.dispose(); p.dispose(); };
  }, [hdr, gl, scene]);
  return u;
}

function Ceu({ u }) {
  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <boxGeometry args={[2, 2, 2]} />
      <shaderMaterial side={THREE.BackSide} depthWrite={false} depthTest={false} uniforms={u} toneMapped={false}
        vertexShader="varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }"
        fragmentShader={`varying vec3 vD; ${CEU_GLSL} void main() { gl_FragColor = vec4(ceu(normalize(vD)), 1.0); }`} />
    </mesh>
  );
}

// água: ondas, reflexo do palácio e o fundo de ladrilho visto com a refração de verdade (índice 1,33)
const materialAgua = (u) => new THREE.ShaderMaterial({
  uniforms: { ...u, ...espelhado, uFundo: { value: 0.75 } },
  vertexShader: "uniform mat4 uRefM; varying vec4 vRef; varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vRef = uRefM * p; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `varying vec4 vRef; varying vec3 vP; uniform sampler2D uRef; uniform float uFundo; ${CEU_GLSL}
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
      gl_FragColor = vec4(mix(fundo, ref, f) + vec3(1.0, 0.85, 0.6) * pow(max(dot(reflect(v, n), uSol), 0.0), 160.0) * 2.0, 1.0);
    }`,
});

// grama: fios instanciados na estufa e no jardim. A semente é fixa: o desenho é sempre o mesmo
function fios(n, sorteia, alto) {
  const g = new THREE.BufferGeometry(), p = [], ind = [];
  for (const [y, l] of [[0, 0.5], [0.4, 0.42], [0.75, 0.26], [1, 0]]) p.push(-l, y, 0, l, y, 0);
  for (let k = 0; k < 3; k++) ind.push(2 * k, 2 * k + 1, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 2);
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ind);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 0.9 : i % 3 === 2 ? 0.45 : 0)), 3)); // normal para cima: a luz fica macia
  const m = remendar(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7, side: THREE.DoubleSide }), { sss: "#a8d63a", grama: true });
  const im = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(), c = new THREE.Color();
  let s = 7; const ale = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < n; k++) {
    let q; do q = sorteia(ale); while (!q);
    o.position.set(...q); o.rotation.y = ale() * 6.283; const h = alto * (0.55 + ale() * 0.75); o.scale.set(0.014 + ale() * 0.01, h, 1); o.updateMatrix();
    im.setMatrixAt(k, o.matrix); im.setColorAt(k, c.setHSL(0.22 + ale() * 0.07, 0.5 + ale() * 0.15, 0.2 + ale() * 0.13));
  }
  im.receiveShadow = true; im.layers.set(1); im.computeBoundingSphere();
  return im;
}

// poeira, pólen, brasas: uma nuvem só que acompanha a câmera; cor, brilho e subida mudam com o lugar
const POEIRA = 700, CAIXA = new THREE.Vector3(16, 7, 16);
function Poeira({ tema }) {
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

export function Ambiente({ cena, pontos, atual, api, luzes }) {
  const { gl, scene, camera } = useThree(), u = useCeu();
  const r = useMemo(() => vestir(cena), [cena]);
  const alto = useRef(null), mira = useRef(null), geral = useRef(null), fitas = useRef(null), lampadas = useRef(null), sol = useRef(null), onde = useRef(5);
  const tema = atual < 0 ? 5 : atual;

  const espelho = useMemo(() => {
    const e = new Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.003 });
    e.rotation.x = -Math.PI / 2;
    const t = e.getRenderTarget().texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; // piso áspero lê o reflexo borrado
    espelhado.uRef.value = t; espelhado.uRefM.value = new THREE.Matrix4();
    return e;
  }, []);
  useEffect(() => () => espelho.dispose(), [espelho]);

  const grama = useMemo(() => {
    if (!ligado("grama")) return [];
    const eixo = angulo(pontos.obra_1), pedras = Object.entries(pontos).filter(([n]) => n.startsWith("bate_1_")).map(([, p]) => p), v = new THREE.Vector3();
    const estufa = fios(16000, (a) => { // só onde não há móvel
      polar(16.6 + Math.sqrt(a()) * 10.9, eixo + (a() - 0.5) * 0.62, 0, v);
      return pedras.some((p) => p.raio > 0.55 && Math.hypot(p.x - v.x, p.z - v.z) < p.raio * 0.85) ? null : [v.x, 0, v.z];
    }, 0.17);
    const jardim = fios(30000, (a) => {
      const x = 3.7 + a() ** 1.7 * 27.3, // mais denso perto do caminho
        z = 28.4 + a() * 30.6;
      return x > 6.8 && x < 14.2 && z > 31.8 && z < 54.2 ? null : [a() < 0.5 ? -x : x, -0.6, z];
    }, 0.26);
    return [estufa, jardim];
  }, [pontos]);
  useEffect(() => () => grama.forEach((g) => { g.geometry.dispose(); g.material.dispose(); g.dispose(); }), [grama]);

  useEffect(() => { camera.layers.enable(1); }, [camera]);
  useEffect(() => { const m = materialAgua(u); r.agua.forEach((o) => { o.material = m; }); return () => m.dispose(); }, [r, u]);
  useEffect(() => { sol.current.shadow.needsUpdate = true; alto.current.target = mira.current; luzes.current = { sol: sol.current, alto: alto.current }; }, [luzes]);

  // os espelhos do salão de beleza guardam uma foto do quarto, tirada uma vez
  useEffect(() => {
    if (atual !== 2 || !r.espelhos.length || r.espelhos[0].material.envMap) return;
    const t = setTimeout(() => {
      const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.2, 60, rt);
      polar(21.5, angulo(pontos.obra_3), 1.7, c.position); c.updateMatrixWorld();
      r.espelhos.forEach((o) => { o.visible = false; }); escondePiso(true); c.update(gl, scene); escondePiso(false);
      const p = new THREE.PMREMGenerator(gl), env = p.fromCubemap(rt.texture); p.dispose(); rt.dispose();
      r.espelhos.forEach((o) => { o.visible = true; o.material.envMap = env.texture; o.material.envMapIntensity = 1; o.material.needsUpdate = true; });
    }, 900);
    return () => clearTimeout(t);
  }, [atual, r, gl, scene, pontos]);
  const escondePiso = (sim) => [r.pisos, r.agua].forEach((l) => l.forEach((o) => { o.visible = !sim; }));

  useFrame(({ clock, size }, dtReal) => {
    const dt = Math.min(dtReal, 0.05), T = TEMAS[onde.current], k = 1 - Math.exp(-dt * 4), t = clock.elapsedTime, fora = camera.position.z > 22;
    if (!reduz) vento.uT.value += dt;
    const j = api.current?.jogo; if (j) vento.uPe.value.set(j.x, 0, j.z); else vento.uPe.value.set(0, -99, 0);
    // troca de lugar: a luz apaga onde está e acende no outro, sem atravessar parede
    const saindo = onde.current !== tema;
    if (saindo && alto.current.intensity < T.alto[1] * 0.08 + 0.5) {
      onde.current = tema;
      const N = TEMAS[tema], eixo = tema < 5 ? angulo(pontos[`obra_${tema + 1}`]) : 0;
      if (tema < 5) { polar(21.2, eixo, 6.7, alto.current.position); polar(22.8, eixo, 0, mira.current.position); } else { alto.current.position.set(0, 14.5, 0); mira.current.position.set(0, 0, 0); }
      mira.current.updateMatrixWorld(); alto.current.color.copy(N.alto[0]); alto.current.angle = tema < 5 ? 1.18 : 0.62;
      fitas.current.children.forEach((l, n) => { l.color.copy(N.fita[0]); if (tema < 5) polar(26.3, eixo + (n ? 0.13 : -0.13), 5.7, l.position); });
      lampadas.current.children.forEach((l, n) => { const p = N.pontos[n]; if (p) { l.color.copy(p[3]); polar(Math.hypot(p[0], p[1]), eixo + Math.atan2(p[0], p[1]), p[2], l.position); } });
    }
    const N = TEMAS[onde.current], vai = (l, f, kk = k) => { l.intensity += ((saindo ? 0 : f) - l.intensity) * kk; }, rapido = saindo ? 1 - Math.exp(-dt * 9) : k;
    vai(alto.current, N.alto[1], rapido);
    fitas.current.children.forEach((l) => vai(l, N.fita[1], rapido));
    lampadas.current.children.forEach((l, n) => { const f = N.pontos[n]?.[4] ?? 0; vai(l, N.fogo && !reduz ? f * (1 + 0.18 * Math.sin(t * 11 + n * 2) + 0.12 * Math.sin(t * 23.7 + n)) : f, N.fogo && !saindo ? 0.5 : rapido); });
    geral.current.intensity += ((fora ? 0.25 : TEMAS[tema].geral) - geral.current.intensity) * k;
    scene.environmentIntensity += ((fora ? 0.5 : TEMAS[tema].ceu) - scene.environmentIntensity) * k;

    // reflexo: um plano só, no nível do piso; do lado de fora, no nível da água
    if (!ligado("reflexo")) return;
    const e = espelho, dpr = gl.getPixelRatio(), w = Math.round(size.width * dpr / 2), h = Math.round(size.height * dpr / 2), rt = e.getRenderTarget();
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    e.position.y = fora ? -0.45 : 0; e.updateMatrixWorld();
    camera.updateMatrixWorld();
    escondePiso(true); e.onBeforeRender(gl, scene, camera); escondePiso(false);
    // a matriz do three sai do plano; aqui os materiais usam a posição no mundo
    espelhado.uRefM.value.copy(e.material.uniforms.textureMatrix.value).multiply(inversa.copy(e.matrixWorld).invert());
  }, 0.5);

  return (
    <>
      <Ceu u={u} />
      <hemisphereLight ref={geral} args={["#fff3e2", "#8a7560", 0.5]} />
      <directionalLight ref={sol} position={SOL.clone().multiplyScalar(2)} color={COR_SOL} intensity={3} castShadow={ligado("sombra")}
        shadow-mapSize={[2048, 2048]} shadow-radius={2.5} shadow-bias={-0.0004} shadow-normalBias={0.06} shadow-autoUpdate={false}>
        <orthographicCamera attach="shadow-camera" args={[-62, 62, 62, -62, 10, 220]} />
      </directionalLight>
      <spotLight ref={alto} position={[0, 14.5, 0]} angle={0.62} penumbra={0.85} intensity={0} decay={1.7} distance={26} castShadow={ligado("sombra")}
        shadow-mapSize={[1024, 1024]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-camera-near={0.3} />
      <object3D ref={mira} />
      <group ref={fitas}>{[0, 1].map((n) => <pointLight key={n} intensity={0} decay={1.8} distance={9} />)}</group>
      <group ref={lampadas}>{[0, 1].map((n) => <pointLight key={n} intensity={0} decay={1.8} distance={13} />)}</group>
      {grama.map((g, n) => <primitive key={n} object={g} visible={n === 0 ? atual === 0 || atual === 1 || atual === -1 : atual < 0} />)}
      {ligado("particulas") && <Poeira tema={tema} />}
    </>
  );
}
const inversa = new THREE.Matrix4();
