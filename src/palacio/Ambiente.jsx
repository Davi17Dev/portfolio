// Céu, sol, luz de cada quarto, reflexo no piso, água, grama e poeira no ar.
import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { angulo, polar } from "./rotas.js";
import { remendar, vestir } from "./materiais.js";
import { Ceu, Poeira, gramado, materialAgua, vento } from "./natureza.jsx";
import { useReflexo } from "./reflexo.js";
import { COR_SOL, SOL, SOL_N, TEMAS } from "./temas.js";
import { NoComodo, mostrarTudo, vista } from "./Quartos.jsx";
import { FORA } from "./visao.js";
import Efeitos from "./Efeitos.jsx";
import { ligado } from "./ligado.js";
import { reduz } from "./Camera.jsx";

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

export default function Ambiente({ cena, pontos, atual, api, luzes }) {
  const { gl, scene, camera } = useThree(), u = useCeu();
  const r = useMemo(() => vestir(cena), [cena]);
  const alto = useRef(null), mira = useRef(null), geral = useRef(null), fitas = useRef(null), lampadas = useRef(null), sol = useRef(null), onde = useRef(5);
  const tema = atual < 0 ? 5 : atual;

  const grama = useMemo(() => {
    if (!ligado("grama")) return { estufa: [], jardim: [] };
    return gramado(pontos, remendar(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7, side: THREE.DoubleSide }), { sss: "#a8d63a", grama: true }), { estufa: 16000, jardim: 30000 });
  }, [pontos]);
  useEffect(() => () => [...grama.estufa, ...grama.jardim].forEach((g) => { g.geometry.dispose(); g.material.dispose(); g.dispose(); }), [grama]);

  useEffect(() => { camera.layers.enable(1); }, [camera]);
  useEffect(() => { const m = materialAgua(u); r.agua.forEach((o) => { o.material = m; }); return () => m.dispose(); }, [r, u]);
  useEffect(() => { sol.current.shadow.needsUpdate = true; alto.current.target = mira.current; luzes.current = { sol: sol.current, alto: alto.current }; }, [luzes]);

  // os espelhos do salão de beleza guardam uma foto do quarto, tirada uma vez
  useEffect(() => {
    if (atual !== 2 || !r.espelhos.length || r.espelhos[0].material.envMap) return;
    const t = setTimeout(() => {
      const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.2, 60, rt);
      polar(21.5, angulo(pontos.obra_3), 1.7, c.position); c.updateMatrixWorld();
      r.espelhos.forEach((o) => { o.visible = false; }); mostrarTudo(); escondePiso(true); c.update(gl, scene); escondePiso(false);
      const p = new THREE.PMREMGenerator(gl), env = p.fromCubemap(rt.texture); p.dispose(); rt.dispose();
      r.espelhos.forEach((o) => { o.visible = true; o.material.envMap = env.texture; o.material.envMapIntensity = 1; o.material.needsUpdate = true; });
    }, 900);
    return () => clearTimeout(t);
  }, [atual, r, gl, scene, pontos]);
  const refletir = useReflexo(0.5, true, (sim) => escondePiso(sim)), quadro = useRef(0), vi = useRef(0);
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

    // a sombra da luz do teto só é refeita quando algo se mexe embaixo dela, e um quadro sim, outro não
    const f = quadro.current++;
    if (f < 90 || saindo || vi.current !== vista.muda || f % 60 === 0 || (f % 2 === 0 && (j?.andando || (!reduz && MEXE[tema])))) alto.current.shadow.needsUpdate = true;
    vi.current = vista.muda;

    if (ligado("reflexo")) refletir({ gl, scene, camera, size });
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
        shadow-mapSize={[1024, 1024]} shadow-radius={5} shadow-autoUpdate={false} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-camera-near={0.3} />
      <object3D ref={mira} />
      <group ref={fitas}>{[0, 1].map((n) => <pointLight key={n} intensity={0} decay={1.8} distance={9} />)}</group>
      <group ref={lampadas}>{[0, 1].map((n) => <pointLight key={n} intensity={0} decay={1.8} distance={13} />)}</group>
      <NoComodo n={0}>{grama.estufa.map((g, n) => <primitive key={n} object={g} />)}</NoComodo>
      <NoComodo n={FORA}>{atual < 0 && grama.jardim.map((g, n) => <primitive key={n} object={g} />)}</NoComodo>
      {ligado("particulas") && <Poeira tema={tema} />}
      <Efeitos atual={atual} luzes={luzes} />
    </>
  );
}
const MEXE = [true, true, true, false, true, false]; // bichos, planetas, cadeira e logos
