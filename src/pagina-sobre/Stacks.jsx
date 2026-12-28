// Stacks: depois da "Minha história" a tela continua preta, com uma lâmpada pendurada (modelo do Blender,
// public/modelos/lampada.glb). No escuro os logos ficam brincando, só com a borda verde acesa.
// Puxando a cordinha a lâmpada pisca e acende, o fundo vira branco e os logos levam um susto e se organizam numa grade.
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ICONES } from "../cena/icones.js";
import { geometria } from "../cena/Linguagens.jsx";
import "./stacks.css";

// a lista de stacks: trocar aqui (o slug precisa existir em src/cena/icones.js)
const STACKS = [
  { slug: "javascript", area: "Linguagem" },
  { slug: "typescript", area: "Linguagem" },
  { slug: "python", area: "Linguagem" },
  { slug: "php", area: "Linguagem" },
  { slug: "dart", area: "Linguagem" },
  { slug: "html5", area: "Web" },
  { slug: "css", area: "Web" },
  { slug: "react", area: "Front-end" },
  { slug: "nextdotjs", area: "Front-end" },
  { slug: "angular", area: "Front-end" },
  { slug: "tailwindcss", area: "Front-end" },
  { slug: "gsap", area: "Animação" },
  { slug: "threedotjs", area: "3D na web" },
  { slug: "flutter", area: "Mobile" },
  { slug: "nodedotjs", area: "Back-end" },
  { slug: "postgresql", area: "Banco" },
  { slug: "mysql", area: "Banco" },
  { slug: "firebase", area: "Banco" },
  { slug: "docker", area: "Infra" },
  { slug: "git", area: "Versões" },
  { slug: "github", area: "Versões" },
  { slug: "vite", area: "Build" },
  { slug: "claude", area: "IA" },
  { slug: "openai", area: "IA" },
  { slug: "googlegemini", area: "IA" },
  { slug: "arduino", area: "IoT" },
  { slug: "espressif", area: "IoT" },
  { slug: "blender", area: "3D" },
];

const MODELO = "./modelos/lampada.glb";
const S = 8; // escala da lâmpada (o modelo está em metros: 22 cm de altura)
const TOPO_SOQUETE = 0.058, CENTRO_BULBO = -0.118, FUNDO_BULBO = -0.1655, SAIDA = [0.0275, 0.002, 0]; // medidas do .blend
const CORDA = 1.25, NOS = 14; // comprimento da cordinha e quantos pontos na física
const ESCURO = new THREE.Color("#141414"), CLARO = new THREE.Color("#f5f5f2");
const BORDA = { value: 1 }; // brilho da borda verde dos logos (1 no escuro, 0 aceso)
const agora = () => performance.now() / 1000;
const reduz = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// material dos logos: verniz brilhante + borda verde volt que só aparece no escuro
function materialLogo(cor) {
  const m = new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBorda = BORDA;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uBorda;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        // o max evita pow de número negativo (dá NaN, e o bloom espalha o NaN: a tela inteira piscava preta)
        float fres = pow(max(0.0, 1.0 - abs(dot(normal, normalize(vViewPosition)))), 2.2);
        totalEmissiveRadiance += vec3(0.69, 0.98, 0.012) * fres * uBorda * 2.4;`);
  };
  return m;
}

// passa o render pelo bloom (o brilho do filamento e das bordas)
function Efeitos() {
  const { gl, scene, camera, size } = useThree();
  const comp = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.35, 0.97)); // limiar alto: o fundo branco não brilha
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);
  useEffect(() => { comp.setPixelRatio(gl.getPixelRatio()); comp.setSize(size.width, size.height);
    const r = gl.getPixelRatio() / 2; comp.passes[1].setSize(size.width * r, size.height * r); // o brilho é borrado: metade da resolução basta
  }, [comp, gl, size]);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.background = ESCURO.clone();
    return () => { scene.environment?.dispose(); pm.dispose(); };
  }, [gl, scene]);
  useFrame((_, dt) => comp.render(dt), 1);
  return null;
}

// onde fica o ponto de cima da lâmpada (o fio sai do teto até ali)
const pivoY = (vh) => vh / 2 - 0.7;

function Lampada({ e }) {
  const { scene: modelo } = useGLTF(MODELO);
  const { viewport, camera, scene, size } = useThree();
  const grupo = useRef(), corda = useRef(), pux = useRef(), luz = useRef();

  const { lamp, puxador, fil } = useMemo(() => {
    const lamp = modelo.clone(true);
    // transparente comum: com `transmission` o three desenha a cena inteira duas vezes por quadro e a rolagem engasgava
    const vidro = new THREE.MeshPhysicalMaterial({ color: "#b98a4e", transparent: true, depthWrite: false, roughness: 0.05, clearcoat: 1 });
    vidro.onBeforeCompile = (sh) => { // quase invisível no meio e mais forte no contorno, como vidro
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>",
        "diffuseColor.a = mix(0.06, 0.75, pow(max(0.0, 1.0 - abs(dot(normal, normalize(vViewPosition)))), 2.5));\n#include <opaque_fragment>");
    };
    const fil = new THREE.MeshStandardMaterial({ color: "#2a1d12", emissive: "#ff8a2a", emissiveIntensity: 0, roughness: 0.5 });
    lamp.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name === "vidro") o.material = vidro;
      if (o.material.name === "filamento") o.material = fil;
    });
    const puxador = lamp.getObjectByName("puxador");
    puxador.removeFromParent();
    puxador.position.set(0, -0.0075 * S, 0); // o topo do puxador fica no fim da corda
    puxador.scale.setScalar(S);
    return { lamp, puxador, fil };
  }, [modelo]);

  // pontos da corda (física verlet), em coordenadas do mundo
  const nos = useMemo(() => Array.from({ length: NOS + 1 }, () => ({ p: new THREE.Vector3(), a: new THREE.Vector3() })), []);
  const tmp = useMemo(() => ({ ancora: new THREE.Vector3(), d: new THREE.Vector3(), v: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion() }), []);
  const iniciado = useRef(false);

  useFrame((_, dtReal) => {
    const dt = Math.min(dtReal, 1 / 30), t = agora();
    const g = grupo.current;
    g.position.set(0, pivoY(viewport.height), 0);

    // --- a luz: pisca duas vezes e firma; apagando, cai rápido
    const k = t - e.tLiga;
    let alvoFil = 0;
    if (e.ligada) alvoFil = reduz || k > 0.42 ? 1 : k < 0.06 ? 1 : k < 0.14 ? 0.08 : k < 0.22 ? 0.85 : k < 0.3 ? 0.15 : 1;
    e.fil = e.ligada ? alvoFil : e.fil * Math.exp(-dt * 14);
    const alvoLuz = e.ligada && (reduz || k > 0.32) ? 1 : 0;
    e.luz += (alvoLuz - e.luz) * (1 - Math.exp(-dt * (alvoLuz ? 4.5 : 6)));
    fil.emissiveIntensity = 0.04 + e.fil * (7 - 3 * e.luz); // no claro o brilho baixa um pouco para a lâmpada continuar visível
    luz.current.intensity = e.fil * 2.5;
    scene.background.lerpColors(ESCURO, CLARO, e.luz);
    scene.environmentIntensity = 0.05 + 0.95 * e.luz;
    BORDA.value = 1 - e.luz;

    // --- balanço da lâmpada (pêndulo com mola)
    e.vBal += (-e.bal * 16 - e.vBal * 1.8) * dt;
    e.bal += e.vBal * dt;
    g.rotation.z = e.bal;
    g.updateMatrixWorld();
    tmp.ancora.set(SAIDA[0] * S, (SAIDA[1] - TOPO_SOQUETE) * S, 0);
    g.localToWorld(tmp.ancora);

    // --- a cordinha
    const seg = CORDA / NOS;
    if (!iniciado.current) {
      nos.forEach((n, i) => { n.p.set(tmp.ancora.x, tmp.ancora.y - i * seg, 0); n.a.copy(n.p); });
      iniciado.current = true;
    }
    const fim = nos[NOS];
    if (e.puxao) { fim.p.y -= 0.45; e.puxao = false; } // clique ou teclado: um puxão rápido
    for (let i = 1; i <= NOS; i++) {
      const n = nos[i];
      if (i === NOS && e.arrasto) continue;
      tmp.v.subVectors(n.p, n.a).multiplyScalar(0.982);
      n.a.copy(n.p);
      n.p.add(tmp.v);
      n.p.y -= 16 * dt * dt;
      n.p.z *= 0.9;
    }
    if (e.arrasto) {
      tmp.d.subVectors(e.mundo, tmp.ancora);
      const max = CORDA * 1.4;
      if (tmp.d.length() > max) tmp.d.setLength(max);
      fim.p.copy(tmp.ancora).add(tmp.d); fim.a.copy(fim.p);
      e.puxado = Math.max(0, tmp.ancora.y - CORDA - fim.p.y);
      e.vBal += (fim.p.x - tmp.ancora.x) * dt * 0.8; // puxar de lado balança a lâmpada
    }
    for (let it = 0; it < 16; it++) {
      nos[0].p.copy(tmp.ancora);
      for (let i = 0; i < NOS; i++) {
        const a = nos[i].p, b = nos[i + 1].p;
        tmp.d.subVectors(b, a);
        const dist = tmp.d.length() || 1e-6;
        const corr = (dist - seg) / dist;
        const presoA = i === 0, presoB = i + 1 === NOS && e.arrasto;
        if (presoA && presoB) continue;
        if (presoA) b.addScaledVector(tmp.d, -corr);
        else if (presoB) a.addScaledVector(tmp.d, corr);
        else { a.addScaledVector(tmp.d, corr * 0.5); b.addScaledVector(tmp.d, -corr * 0.5); }
      }
    }
    nos[0].p.copy(tmp.ancora);

    const curva = new THREE.CatmullRomCurve3(nos.map((n) => n.p));
    corda.current.geometry.dispose();
    corda.current.geometry = new THREE.TubeGeometry(curva, 48, 0.008, 6, false);

    // o puxador segue a ponta, alinhado com o último pedaço da corda
    tmp.d.subVectors(nos[NOS - 1].p, fim.p).normalize();
    tmp.q.setFromUnitVectors(tmp.up, tmp.d);
    pux.current.position.copy(fim.p);
    pux.current.quaternion.copy(tmp.q);

    // o botão invisível (arrastar, clicar, teclado) acompanha o puxador na tela
    tmp.v.copy(fim.p).addScaledVector(tmp.d, -0.1).project(camera);
    e.botaoX = (tmp.v.x * 0.5 + 0.5) * size.width;
    e.botaoY = (-tmp.v.y * 0.5 + 0.5) * size.height;
    if (e.botao) e.botao.style.transform = `translate(${e.botaoX}px, ${e.botaoY}px)`;
  });

  return (
    <>
      <group ref={grupo}>
        {/* o fio do teto até o soquete */}
        <mesh position={[0, 2, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 4, 16]} />
          <meshStandardMaterial color="#1b1b1b" roughness={0.55} />
        </mesh>
        <primitive object={lamp} position={[0, -TOPO_SOQUETE * S, 0]} scale={S} />
        <pointLight ref={luz} position={[0, (FUNDO_BULBO - TOPO_SOQUETE) * S - 0.15, 0.3]} color="#ffd9a8" intensity={0} decay={1.6} />
      </group>
      <mesh ref={corda}>
        <bufferGeometry />
        <meshStandardMaterial color="#d9d2c3" roughness={0.9} />
      </mesh>
      <group ref={pux}><primitive object={puxador} /></group>
    </>
  );
}

// a grade com a luz acesa: usa a tela toda, pulando o vão da lâmpada, e escolhe o número de colunas que deixa os logos maiores
function grade(n, vw, vh, px) {
  const topo = vh / 2 - vh * 0.07 - Math.min(64, Math.max(30, px * 0.042)) * 1.8 * (vw / px) - 0.65; // abaixo do título
  const base = -vh / 2 + 0.7, fimLampada = pivoY(vh) - (TOPO_SOQUETE - FUNDO_BULBO) * S;
  let melhor = { tam: 0, pos: [] };
  for (let cols = 3; cols <= 11; cols++) for (let rows = 2; rows <= 12; rows++) {
    const gx = Math.min(1.7, (vw * 0.92) / cols), gy = Math.min(1.5, (topo - base) / (rows - 1));
    const lado = Math.min(gx / 1.5, gy / 1.75, 0.8), linhas = [];
    for (let l = 0; l < rows; l++) {
      const y = topo - l * gy, xs = [];
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * gx;
        if (y + lado / 2 > fimLampada - 0.35 && Math.abs(x) < 0.45 + lado / 2) continue; // aqui estão o bulbo e a cordinha
        xs.push(x);
      }
      linhas.push({ y, xs });
    }
    const vagas = linhas.reduce((s, l) => s + l.xs.length, 0), sobra = vagas - n;
    if (sobra < 0 || sobra >= cols || lado <= melhor.tam) continue;
    const ult = linhas[rows - 1], m = ult.xs.length - sobra; // a última linha fica centralizada
    if (m < 1) continue;
    ult.xs = Array.from({ length: m }, (_, c) => (c - (m - 1) / 2) * gx);
    melhor = { tam: lado, pos: linhas.flatMap((l) => l.xs.map((x) => [x, l.y])) };
  }
  return melhor;
}

function Logos({ e, ligada }) {
  const { viewport, size } = useThree();
  const g = useMemo(() => grade(STACKS.length, viewport.width, viewport.height, size.width), [viewport.width, viewport.height, size.width]);
  const itens = useMemo(() => STACKS.map((s, i) => {
    const ic = ICONES.find((x) => x.slug === s.slug);
    return {
      ...s, nome: ic.nome, geo: geometria(ic.d), mat: materialLogo(ic.cor),
      pos: new THREE.Vector3((Math.random() - 0.5) * 6, -1 - Math.random(), 0), vel: new THREE.Vector3(),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)),
      w: new THREE.Vector3(0, 0.5 + Math.random() * 0.4, 0), base: new THREE.Vector3(),
      ux: ((i % 9) + 0.5) / 9 - 0.5 + (Math.random() - 0.5) * 0.18, uy: Math.random(), uz: Math.random() - 0.5,
      fase: Math.random() * 10, prox: agora() + 1.5 + Math.random() * 4, assustado: false,
    };
  }), []);
  const grupos = useRef([]), malhas = useRef([]), rotulos = useRef([]);
  const tmp = useMemo(() => ({ alvo: new THREE.Vector3(), d: new THREE.Vector3(), qa: new THREE.Quaternion(), dq: new THREE.Quaternion(), eixo: new THREE.Vector3() }), []);
  const primeiro = useRef(true);

  useFrame((_, dtReal) => {
    const dt = Math.min(dtReal, 1 / 30), t = agora();
    const vw = viewport.width, vh = viewport.height;
    const tam = g.tam / 24; // o SVG tem 24 de lado
    const k = t - e.tLiga;

    itens.forEach((it, i) => {
      const gr = grupos.current[i], m = malhas.current[i];
      if (!gr || !m) return;
      const naGrade = e.ligada && (reduz || k > 0.5 + i * 0.035);
      if (naGrade) {
        tmp.alvo.set(g.pos[i][0], g.pos[i][1], 0);
      } else {
        // brincando no escuro: cada um passeia em volta do seu lugar e foge do mouse
        tmp.alvo.set(it.ux * vw * 0.92 + Math.sin(t * 0.7 + it.fase) * 0.45,
          -vh * 0.42 + it.uy * vh * 0.7 + Math.sin(t * 1.1 + it.fase * 2) * 0.3,
          it.uz * 1.6 + Math.sin(t * 0.5 + it.fase) * 0.4);
        if (e.dentro) {
          tmp.d.subVectors(it.pos, e.mundo); tmp.d.z = 0;
          const dist = tmp.d.length();
          if (dist < 1.4) tmp.alvo.addScaledVector(tmp.d.normalize(), (1.4 - dist) * 1.2);
        }
        // de vez em quando um deles dá um pulinho com cambalhota
        if (t > it.prox && !e.ligada) { it.vel.y += 3.2; it.w.x += 10 * (Math.random() < 0.5 ? 1 : -1); it.prox = t + 2.5 + Math.random() * 5; }
      }
      // o susto quando a luz acende
      if (e.ligada && !it.assustado && k > 0.12 && !reduz) {
        it.vel.y += 3 + Math.random() * 2; it.vel.x += (Math.random() - 0.5) * 3;
        it.w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 8);
        it.assustado = true;
      }
      if (!e.ligada) it.assustado = false;

      if (primeiro.current && reduz) it.pos.copy(tmp.alvo);
      const mola = naGrade ? 60 : 5, atrito = naGrade ? 9.5 : 2.6;
      it.vel.addScaledVector(tmp.d.subVectors(tmp.alvo, it.pos), mola * dt).multiplyScalar(Math.exp(-atrito * dt));
      it.pos.addScaledVector(it.vel, dt);
      gr.position.copy(it.pos);

      if (naGrade) {
        // de frente e parado: aceso, o cursor não mexe nos logos (senão o reflexo da luz corre por cima deles)
        it.q.slerp(tmp.qa, 1 - Math.exp(-dt * 8));
        it.w.multiplyScalar(Math.exp(-dt * 6));
      } else {
        const giro = it.w.length();
        if (giro > 1e-4) { tmp.dq.setFromAxisAngle(tmp.eixo.copy(it.w).divideScalar(giro), giro * dt); it.q.premultiply(tmp.dq); }
        it.w.x *= Math.exp(-dt * 1.6); it.w.z *= Math.exp(-dt * 1.6);
        it.w.y += (0.55 - it.w.y) * (1 - Math.exp(-dt * 1.2));
      }
      m.quaternion.copy(it.q);
      m.scale.set(tam, -tam, tam); // o SVG tem o y para baixo
      if (rotulos.current[i]) rotulos.current[i].position.y = -tam * 18; // o nome fica logo embaixo, do tamanho do logo
    });
    primeiro.current = false;
  });

  return itens.map((it, i) => (
    <group key={it.slug} ref={(el) => (grupos.current[i] = el)}>
      <mesh ref={(el) => (malhas.current[i] = el)} geometry={it.geo} material={it.mat} />
      <group ref={(el) => (rotulos.current[i] = el)}><Html center zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
        <span className={"stk-rotulo" + (ligada ? " on" : "")} style={{ transitionDelay: ligada ? `${0.9 + i * 0.035}s` : "0s" }}>
          <b>{it.nome}</b><small>{it.area}</small>
        </span>
      </Html></group>
    </group>
  ));
}

export default function Stacks() {
  const secao = useRef(null);
  const e = useRef({
    ligada: reduz, tLiga: -100, fil: reduz ? 1 : 0, luz: reduz ? 1 : 0, bal: 0, vBal: 0,
    arrasto: false, puxado: 0, puxao: false, dentro: false, mundo: new THREE.Vector3(), botao: null,
  }).current;
  const [ligada, setLigada] = useState(reduz);
  const [visivel, setVisivel] = useState(false);
  const cam = useRef(null);

  const alternar = (valor = !e.ligada) => {
    if (valor === e.ligada) return;
    e.ligada = valor; e.tLiga = agora();
    e.vBal += valor ? 0.6 : -0.4;
    setLigada(valor);
  };

  // ponteiro → ponto no plano z = 0 da cena
  const paraMundo = (cx, cy) => {
    const r = secao.current.getBoundingClientRect(), c = cam.current;
    if (!c) return;
    const v = new THREE.Vector3(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(c);
    v.sub(c.position).normalize();
    e.mundo.copy(c.position).addScaledVector(v, -c.position.z / v.z);
  };

  useEffect(() => {
    const el = secao.current;
    const mover = (ev) => { paraMundo(ev.clientX, ev.clientY); e.dentro = true; };
    const sair = () => (e.dentro = false);
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerleave", sair);
    // só desenha quando aparece; se a pessoa passar sem acender, acende sozinha (não prende o scroll)
    const io = new IntersectionObserver(([en]) => {
      setVisivel(en.isIntersecting);
      if (!en.isIntersecting && en.boundingClientRect.top < 0) alternar(true);
    }, { rootMargin: "100px 0px" });
    io.observe(el);
    return () => { el.removeEventListener("pointermove", mover); el.removeEventListener("pointerleave", sair); io.disconnect(); };
  }, []);

  // arrastar a cordinha (o botão fica em cima do puxador)
  const descer = (ev) => {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    e.arrasto = true; e.puxado = 0; e.inicio = { x: ev.clientX, y: ev.clientY, t: agora() };
    paraMundo(ev.clientX, ev.clientY);
  };
  const mover = (ev) => { if (e.arrasto) paraMundo(ev.clientX, ev.clientY); };
  const soltar = (ev) => {
    if (!e.arrasto) return;
    e.arrasto = false;
    const curto = Math.hypot(ev.clientX - e.inicio.x, ev.clientY - e.inicio.y) < 6;
    if (e.puxado > 0.22) alternar();
    else if (curto) { e.puxao = true; alternar(); }
  };

  return (
    <section id="stacks" ref={secao} className={ligada ? "ligada" : ""} aria-labelledby="stk-titulo">
      <Canvas className="stk-canvas" flat dpr={[1, 1.5]} gl={{ antialias: false }} /* quem desenha na tela é o composer: a suavização do canvas só gastava */ frameloop={visivel ? "always" : "never"}
        camera={{ position: [0, 0, 10], fov: 35 }} onCreated={(s) => (cam.current = s.camera)}>
        <Suspense fallback={null}>
          <Lampada e={e} />
          <Logos e={e} ligada={ligada} />
          <Efeitos />
        </Suspense>
      </Canvas>

      <div className="stk-titulo">
        <p className="stk-kicker">Stack</p>
        <h2 id="stk-titulo">Linguagens<br />e ferramentas</h2>
      </div>

      <button type="button" className="stk-cordao" ref={(el) => (e.botao = el)} data-lenis-prevent
        aria-pressed={ligada} aria-label={ligada ? "Puxar a cordinha para apagar a luz" : "Puxar a cordinha para acender a luz"}
        onPointerDown={descer} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
        onClick={(ev) => { if (ev.detail === 0) { e.puxao = true; alternar(); } }}>
        <span className="stk-dica" aria-hidden="true">Puxe a cordinha</span>
      </button>
    </section>
  );
}

useGLTF.preload(MODELO);
