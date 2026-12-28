// Veste o modelo: textura, relevo (normal ou bump), aspereza, metal, brilho próprio, luz que atravessa (folhas, cera) e reflexo no piso.
// As texturas são geradas por nós (sem download) e repetem em metros: o UV do palacio.glb está em metros.
import * as THREE from "three";
import { T } from "./tabela.js";
import { balancar } from "./natureza.jsx";
import { espelhado } from "./reflexo.js";

const PASTA = "./texturas/", carregador = new THREE.TextureLoader(), guardadas = {};
function textura(nome, metros, cor) {
  const chave = nome + metros;
  if (guardadas[chave]) return guardadas[chave];
  const base = (guardadas[nome] ??= carregador.load(`${PASTA}${nome}.webp`, () => { for (const k in guardadas) if (k !== nome && guardadas[k].source === base.source) guardadas[k].needsUpdate = true; }));
  const t = base.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 8;
  t.repeat.setScalar(1 / metros);
  if (!base.image) t.version = 0; // a cópia nasce pedindo envio, mas a imagem ainda não chegou
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  if (base.image) t.needsUpdate = true;
  return (guardadas[chave] = t);
}

const SO_ALTURA = ["papelao", "tecido", "couro"]; // estes usam bump; os outros, normal map

// remenda o material padrão do three sem trocar o cálculo de luz dele
export function remendar(m, { reflexo, sss, grama }) {
  const uSss = { value: new THREE.Color(sss ?? 0) }, uReflexo = { value: reflexo ?? 0 };
  m.customProgramCacheKey = () => [!!reflexo, !!sss, !!grama].join();
  m.onBeforeCompile = (s) => {
    if (reflexo) {
      Object.assign(s.uniforms, espelhado, { uReflexo });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uRefM; varying vec4 vRef;").replace("#include <project_vertex>", "#include <project_vertex>\nvRef = uRefM * modelMatrix * vec4(transformed, 1.0);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uRef; uniform float uReflexo; varying vec4 vRef;")
        .replace("#include <opaque_fragment>", `
        vec2 rUv = vRef.xy / vRef.w + (normal - nonPerturbedNormal).xy * 0.06;
        float rFr = 0.1 + 0.9 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
        outgoingLight += min(textureLod(uRef, rUv, roughnessFactor * 7.0).rgb, 4.0) * rFr * uReflexo * (1.0 - 0.7 * roughnessFactor);
        #include <opaque_fragment>`);
    }
    if (sss) {
      s.uniforms.uSss = uSss;
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uSss;").replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>
        void RE_Direct_Sss(const in IncidentLight luz, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial mat, inout ReflectedLight r) {
          RE_Direct_Physical(luz, p, n, v, cn, mat, r);
          float volta = saturate((dot(n, luz.direction) + 0.6) / 2.56), atras = pow(saturate(dot(v, -normalize(luz.direction + n * 0.35))), 3.0);
          r.directDiffuse += luz.color * mat.diffuseColor * uSss * (volta * 0.35 + atras * 0.9);
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Sss`);
    }
    if (grama) balancar(s);
  };
  return m;
}

function criar(m, papelao) {
  const [tex, metros, a = {}] = T[m.name] ?? [];
  const nome = papelao ? "papelao" : tex, r = m.clone();
  r.roughness = 0.75; r.metalness = 0; r.emissiveIntensity = 0;
  for (const k of ["roughness", "metalness"]) if (a[k] !== undefined) r[k] = a[k];
  if (a.color) r.color.set(a.color);
  if (a.brilho) { r.emissive.copy(r.color); r.emissiveIntensity = a.brilho; if (a.brilho > 1) r.color.multiplyScalar(0.3); }
  if (nome && SO_ALTURA.includes(nome)) { r.bumpMap = textura(nome + "_b", papelao ? 0.5 : metros); r.bumpScale = (a.altura ?? 1) * 3; if (papelao) r.roughness = 0.9; }
  else if (nome) {
    r.normalMap = textura(nome + "_n", metros); const f = a.relevo ?? 1; r.normalScale.set(f, -f); // o UV do glTF cresce para baixo
    r.roughnessMap = r.aoMap = textura(nome + "_r", metros); if (a.roughness === undefined) r.roughness = 1;
    if (nome !== "metal") r.map = textura(nome + "_c", metros, true);
  }
  if (a.vidro) { r.transparent = true; r.opacity = a.vidro; r.depthWrite = false; r.roughness = a.roughness ?? 0.05; }
  if (a.reflexo || a.sss) remendar(r, a);
  r.userData = { ...a };
  return r;
}

// troca os materiais do modelo uma vez e devolve o que o resto da cena precisa alcançar
export function vestir(cena) {
  if (cena.userData.vestida) return cena.userData.vestida;
  const feitos = {}, r = { pisos: [], agua: [], espelhos: [], materiais: feitos };
  cena.traverse((o) => {
    if (!o.isMesh) return;
    const bicho = /^bicho_/.test(o.name) || /^bicho_/.test(o.parent.name), antes = o.material, chave = antes.name + (bicho ? "_p" : "");
    if (antes.name === "agua") { r.agua.push(o); return; }
    o.material = feitos[chave] ??= criar(antes, bicho);
    const a = o.material.userData;
    o.castShadow = !a.vidro && !(a.brilho > 1) && antes.name !== "serra" && antes.name !== "chao";
    o.receiveShadow = true;
    if (a.reflexo) r.pisos.push(o);
    if (a.espelho) r.espelhos.push(o);
    if (a.vidro) o.renderOrder = 2;
  });
  return (cena.userData.vestida = r);
}
