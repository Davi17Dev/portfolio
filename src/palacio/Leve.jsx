// O palácio no celular: a luz já vem pronta (calculada no Blender, uma imagem por cômodo) e cada cômodo é um desenho só.
// Sem luz com sombra ao vivo nem efeitos sobre a tela; o tratamento de cor entra em cada material (acabamento.js).
import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { T } from "./tabela.js";
import { SOL_N, TEMAS } from "./temas.js";
import { Ceu, Poeira, balancar, ciprestes, gramado, materialAgua, vento } from "./natureza.jsx";
import { espelhado, useReflexo } from "./reflexo.js";
import { NoComodo, mostrarTudo } from "./Quartos.jsx";
import { FORA } from "./visao.js";
import { angulo, polar } from "./rotas.js";
import { reduz } from "./Camera.jsx";
import { ligado } from "./ligado.js";
import LUZ from "./luz.json"; // força máxima de cada imagem de luz

const LUZES = Object.keys(LUZ), FAIXAS = ["gesso", "pedra", "marmore", "madeira", "tabuas", "terra", "folhagem", "metal", "papelao", "tecido", "couro"];
const RESOLUCAO = [1.5, 1.1, 0.8]; // pontos por ponto de tela em cada degrau
const passada = { value: 0 }, vivo = { value: 0 }; // 1 enquanto desenha o reflexo; 1 se há reflexo neste quadro

// a folha única (trim sheet): uma faixa de 256 x 256 por textura, empilhadas na ordem de FAIXAS
function useFolha() {
  const img = useLoader(THREE.ImageLoader, "./texturas/folha.webp");
  return useMemo(() => {
    const L = img.width, tela = document.createElement("canvas"); tela.width = L; tela.height = img.height;
    const x = tela.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const rgba = x.getImageData(0, 0, L, img.height).data, um = new Uint8Array(rgba.length / 4);
    for (let k = 0; k < um.length; k++) um[k] = rgba[k * 4];
    const t = new THREE.DataArrayTexture(um, L, L, img.height / L);
    t.format = THREE.RedFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }, [img]);
}

// um material para o cômodo inteiro: cor, faixa da folha, brilho e polimento vêm numa lista, pelo número gravado em cada vértice
function materialPronto(lista, luz, escala, folha, tema) {
  const cor = [], jeito = [];
  for (const [nome, ...rgb] of lista) {
    const [tex, metros, a = {}] = T[nome] ?? [], c = new THREE.Color(...rgb); if (a.color) c.set(a.color);
    cor.push(new THREE.Vector4(c.r, c.g, c.b, a.brilho ?? 0));
    // z: reflexo no piso; w: polimento (negativo é metal)
    jeito.push(new THREE.Vector4(FAIXAS.indexOf(tex), 1 / (metros ?? 1), a.reflexo ?? 0, a.metalness ? -a.metalness : Math.max(0, 0.6 - (a.roughness ?? 0.75))));
  }
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...espelhado, uPassada: passada, uVivo: vivo, uCor: { value: cor }, uJeito: { value: jeito }, uLuz: { value: luz }, uEscala: { value: escala }, uFolha: { value: folha }, uTinta: { value: TEMAS[tema].cor }, uSolN: { value: SOL_N } },
    vertexShader: `
      attribute vec4 _mat; attribute vec2 uv1; uniform vec4 uCor[${lista.length}], uJeito[${lista.length}]; uniform mat4 uRefM; uniform float uPassada;
      varying vec2 vUv, vLuz; varying vec3 vP, vN; varying vec4 vRef, vTela; flat varying vec4 vCor, vJeito;
      void main() {
        int m = int(_mat.x + 0.5); vCor = uCor[m]; vJeito = uJeito[m];
        vUv = uv * vJeito.y; vLuz = uv1; vN = mat3(modelMatrix) * normal;
        vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vRef = uRefM * p;
        gl_Position = projectionMatrix * viewMatrix * p; vTela = gl_Position;
        if (uPassada * vJeito.z > 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0); // o piso não entra no próprio reflexo
      }`,
    fragmentShader: `
      #include <common>
      precision highp sampler2DArray;
      uniform sampler2D uLuz, uRef; uniform sampler2DArray uFolha; uniform float uEscala, uVivo; uniform vec3 uTinta;
      varying vec2 vUv, vLuz; varying vec3 vP, vN; varying vec4 vRef, vTela; flat varying vec4 vCor, vJeito;
      void main() {
        vec3 l = texture2D(uLuz, vLuz).rgb; l *= l * uEscala;
        float g = texture(uFolha, vec3(vUv, max(vJeito.x, 0.0))).r; g = vJeito.x < 0.0 ? 1.0 : g * g;
        vec3 v = normalize(vP - cameraPosition), n = normalize(vN); n *= -sign(dot(n, v) + 1e-5);
        float fr = pow(1.0 - max(dot(-v, n), 0.0), 4.0), claro = dot(l, vec3(0.333));
        vec3 r = reflect(v, n), x = vCor.rgb * g * l * (vCor.a > 1.0 ? 0.3 : 1.0);
        if (vJeito.w < 0.0) { float e = smoothstep(-0.5, 0.9, r.y + 0.15 * sin(r.x * 5.0)); x = mix(x, vCor.rgb * (l * 0.5 + 0.12) * (0.35 + 2.2 * e * e), -vJeito.w); }
        else x += l * (0.05 + fr) * vJeito.w * smoothstep(0.0, 1.0, r.y); // brilho de verniz
        x += vCor.rgb * vCor.a;
        if (vJeito.z > 0.0) x += (uVivo > 0.5 ? min(texture2D(uRef, vRef.xy / vRef.w).rgb, 4.0) : vec3(0.42, 0.45, 0.5) * (0.4 + claro)) * (0.1 + 0.9 * fr) * vJeito.z * 0.85;
        x *= uTinta;
        float d = length(vP - cameraPosition); x = mix(x, vec3(0.584, 0.651, 0.701), smoothstep(70.0, 330.0, d));
        x *= 1.0 - 0.3 * smoothstep(0.35, 0.95, length(vTela.xy / vTela.w) * 0.62);
        gl_FragColor = vec4(x, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export default function AmbienteLeve({ cena, pontos, atual, api, onDpr }) {
  const { gl, scene, camera } = useThree(), folha = useFolha();
  const luz = useLoader(THREE.TextureLoader, LUZES.map((n) => `./texturas/luz_${n}.webp`));
  const u = useMemo(() => ({ uSol: { value: SOL_N }, uT: vento.uT }), []);
  const tema = atual < 0 ? 5 : atual, semReflexo = useRef(!ligado("reflexo"));

  const r = useMemo(() => {
    if (cena.userData.vestida) return cena.userData.vestida;
    const feitos = {}, r = { agua: [], espelhos: [] };
    luz.forEach((t) => { t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; });
    cena.traverse((o) => {
      if (!o.isMesh) return;
      const lista = o.userData.materiais, nome = o.material.name, a = T[nome]?.[2] ?? {};
      if (lista) {
        const parte = LUZES.findIndex((n) => o.name.startsWith(n) || (n === "exterior" && o.name.startsWith("terreno")));
        o.material = feitos[o.name.replace("_longe", "")] ??= materialPronto(lista, luz[parte], LUZ[LUZES[parte]], folha, /^quarto_/.test(o.name) ? o.name[7] - 1 : 5);
      } else if (nome === "agua") r.agua.push(o);
      else {
        const c = a.color ? new THREE.Color(a.color) : o.material.color;
        if (a.espelho) { r.espelhos.push(o); o.material = new THREE.MeshBasicMaterial({ color: "#8f979b" }); }
        else if (a.vidro) { o.material = feitos[nome] ??= new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a.vidro, depthWrite: false }); o.renderOrder = 10; }
        else o.material = feitos[nome] ??= new THREE.MeshLambertMaterial({ color: a.brilho > 1 ? "#000" : c, emissive: c, emissiveIntensity: a.brilho ?? 0, side: THREE.DoubleSide }); // o que se mexe
      }
    });
    return (cena.userData.vestida = r);
  }, [cena, luz, folha]);
  useEffect(() => { const m = materialAgua(u); r.agua.forEach((o) => { o.material = m; }); return () => m.dispose(); }, [r, u]);
  useEffect(() => { camera.layers.enable(1); }, [camera]);

  const grama = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { balancar(s); s.vertexShader = s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb *= 0.35 + 1.1 * position.y;"); };
    return gramado(pontos, m, { estufa: 4500, jardim: 7000, largo: 2 });
  }, [pontos]);
  const arvores = useLoader(THREE.TextureLoader, "./texturas/cipreste.webp"), mata = useMemo(() => ciprestes(arvores), [arvores]);

  // os espelhos do salão de beleza guardam uma foto do quarto, tirada uma vez
  useEffect(() => {
    if (atual !== 2 || !r.espelhos.length || r.espelhos[0].material.envMap) return;
    const t = setTimeout(() => {
      const rt = new THREE.WebGLCubeRenderTarget(256), c = new THREE.CubeCamera(0.2, 60, rt);
      polar(21.5, angulo(pontos.obra_3), 1.7, c.position); c.updateMatrixWorld();
      r.espelhos.forEach((o) => { o.visible = false; }); mostrarTudo(); c.update(gl, scene);
      r.espelhos.forEach((o) => { o.visible = true; o.material.color.set("#e8eef0"); o.material.envMap = rt.texture; o.material.needsUpdate = true; });
    }, 900);
    return () => clearTimeout(t);
  }, [atual, r, gl, scene, pontos]);

  const refletir = useReflexo(0.3, false, (sim) => { passada.value = +sim; r.agua.forEach((o) => { o.visible = !sim; }); });
  useFrame(({ size }, dt) => {
    if (!reduz) vento.uT.value += Math.min(dt, 0.05);
    const j = api.current?.jogo; if (j) vento.uPe.value.set(j.x, 0, j.z); else vento.uPe.value.set(0, -99, 0);
    vivo.value = +(!semReflexo.current && atual !== 0 && camera.position.z < 62);
    if (vivo.value) refletir({ gl, scene, camera, size });
  }, 0.5);
  useFrame(() => gl.render(scene, camera), 1);

  // quadros caindo: baixa a resolução e, no último degrau, tira o reflexo. Se nem assim melhorou, o limite não é a placa: volta tudo
  const ritmo = useRef({ n: -90, soma: 0, nivel: 0, inicio: 0, parado: false });
  useFrame((_, dt) => {
    const q = ritmo.current;
    if (q.parado || dt > 0.25 || ++q.n <= 0) return;
    q.soma += dt;
    if (q.n < 60) return;
    const media = q.soma / q.n, lento = media > 1 / 42, fundo = q.nivel === RESOLUCAO.length - 1;
    q.n = -20; q.soma = 0;
    const vai = (nivel) => { q.nivel = nivel; semReflexo.current = nivel === RESOLUCAO.length - 1 || !ligado("reflexo"); onDpr([Math.min(1, RESOLUCAO[nivel]), RESOLUCAO[nivel]]); };
    if (fundo) { q.parado = true; if (media > q.inicio * 0.93) vai(0); }
    else if (lento) { if (!q.nivel) q.inicio = media; vai(q.nivel + 1); }
  });

  return (
    <>
      <Ceu u={u} />
      {/* só para o que se mexe: bichos, boneco, molduras, logos */}
      <hemisphereLight args={["#fff3e2", "#8a7560", 2.2]} />
      <directionalLight position={[6, 14, 8]} color="#fff0dc" intensity={1.6} />
      <NoComodo n={0}>{grama.estufa.map((g, n) => <primitive key={n} object={g} />)}</NoComodo>
      <NoComodo n={FORA}><primitive object={mata} />{atual < 0 && grama.jardim.map((g, n) => <primitive key={n} object={g} />)}</NoComodo>
      <Poeira tema={tema} />
    </>
  );
}
