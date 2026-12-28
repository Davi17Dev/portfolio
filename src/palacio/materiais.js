// Veste o modelo: textura, relevo (normal ou bump), aspereza, metal, brilho próprio, luz que atravessa (folhas, cera) e reflexo no piso.
// As texturas são geradas por nós (sem download) e repetem em metros: o UV do palacio.glb está em metros.
import * as THREE from "three";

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

// material do modelo: [textura, metros por repetição, ajustes]. brilho = força da luz própria; reflexo = espelho no piso; sss = cor da luz que atravessa
const T = {
  parede: ["gesso", 3, { color: "#e6d6ba" }], piso: ["marmore", 2.2, { color: "#5a5248", reflexo: 0.8, relevo: 0.25 }], pedra: ["pedra", 2.6, { color: "#e2d4b8" }], chao: ["terra", 5, { color: "#5f7038" }],
  verde: ["folhagem", 1.1, { color: "#4f7031", sss: "#7fae2c", relevo: 1.6 }], serra: ["terra", 60, { color: "#7d8c78" }],
  ferro: ["metal", 0.6, { metalness: 0.85 }], vidro_janela: [, , { brilho: 0.75, roughness: 0.1 }], cera: [, , { roughness: 0.45, sss: "#ffb45a", brilho: 0.25 }],
  branco: ["gesso", 1.2, { relevo: 0.4, roughness: 0.55 }], preto: ["couro", 0.12, { altura: 0.06, roughness: 0.34 }], metal: ["metal", 0.4, { metalness: 1, color: "#c3c7cc" }], ouro: ["metal", 1.5, { metalness: 0.85, color: "#f0c26a", roughness: 1, relevo: 0.25 }],
  madeira: ["madeira", 1.1, { color: "#a56d3e" }], madeira_escura: ["madeira", 1.1, { color: "#6d472a" }], volt: [, , { roughness: 0.3, brilho: 0.3 }], acesa: [, , { brilho: 3.2 }],
  // 1. estufa
  q1_parede: ["gesso", 2.5], q1_painel: ["gesso", 2.5], q1_moldura: ["madeira", 1.4, { relevo: 0.6 }], q1_piso: ["terra", 2, { color: "#5c6b34" }], q1_teto: [, , { vidro: 0.16, color: "#dff2f6" }], q1_fita: [, , { brilho: 1.6 }],
  terra: ["terra", 0.8, { color: "#5f4129" }], folha: ["folhagem", 0.5, { sss: "#9ed035", relevo: 0.5, roughness: 0.75 }], folha_clara: ["folhagem", 0.5, { sss: "#d3ee5a", relevo: 0.5, roughness: 0.75 }],
  petala: [, , { sss: "#ffd23a", roughness: 0.6 }], tomate: [, , { roughness: 0.22, sss: "#ff5a30" }], laranja: [, , { roughness: 0.4, sss: "#ff8a40" }], palha: ["madeira", 0.35, { relevo: 1.6 }], barro: ["gesso", 0.8, { relevo: 1.5 }],
  // 2. espaço
  q2_parede: ["metal", 3, { metalness: 0.3, relevo: 0.6 }], q2_piso: ["marmore", 2.4, { color: "#1a1f45", reflexo: 1.15, roughness: 0.8 }], q2_painel: ["tecido", 0.8, { altura: 0.6 }], q2_moldura: ["metal", 2, { metalness: 0.7 }], q2_fita: [, , { brilho: 1.8 }],
  neon: [, , { brilho: 0.95 }], ciano: [, , { brilho: 1.5 }], lilas: ["gesso", 0.6, { brilho: 0.35, relevo: 2.5 }], mesa_escura: ["metal", 1, { metalness: 0.7 }], tela: [, , { brilho: 1, roughness: 0.15 }],
  // 3. salão de beleza
  q3_parede: ["gesso", 2.5, { relevo: 0.6, color: "#eda9b8" }], q3_piso: ["marmore", 1.6, { reflexo: 0.6, relevo: 0.3, color: "#ffeceb" }], q3_painel: ["tecido", 1, { altura: 0.5 }], q3_moldura: ["gesso", 3, { relevo: 0.4 }], q3_fita: [, , { brilho: 2 }],
  batom_vermelho: [, , { roughness: 0.28, sss: "#ff2a50" }], batom_rosa: ["couro", 0.16, { altura: 0.1, roughness: 0.4 }], nude: [, , { roughness: 0.35, sss: "#ffb090" }], frasco: [, , { vidro: 0.62, roughness: 0.04 }], espelho: [, , { metalness: 1, roughness: 0.03, color: "#ffffff", espelho: true }],
  // 4. taverna
  q4_parede: ["pedra", 2.8, { color: "#9a8468" }], q4_piso: ["tabuas", 2.2, { color: "#a87647", reflexo: 0.4 }], q4_teto: ["tabuas", 2.6, { color: "#6b4a30" }], q4_painel: ["gesso", 2, { relevo: 1.6 }], q4_moldura: ["madeira", 1.5, { color: "#7a5230" }], q4_fita: [, , { brilho: 2 }],
  fogo: [, , { brilho: 4.5 }], bordo: ["tecido", 0.7, { altura: 1.4, roughness: 0.95 }], osso: ["gesso", 0.5, { sss: "#ffcf90", roughness: 0.6 }], dado: ["marmore", 0.7, { roughness: 0.9 }], dado_roxo: ["marmore", 0.7, { roughness: 0.9 }],
  // 5. portfólio
  q5_parede: ["gesso", 3, { relevo: 0.6 }], q5_piso: ["marmore", 2.6, { reflexo: 0.6, relevo: 0.3 }], q5_painel: ["tecido", 1, { altura: 0.4 }], q5_moldura: ["metal", 1.6, { relevo: 0.5 }], q5_fita: [, , { brilho: 1.4 }], tela_escura: [, , { roughness: 0.12 }],
};
const SO_ALTURA = ["papelao", "tecido", "couro"]; // estes usam bump; os outros, normal map

export const espelhado = { uRef: { value: null }, uRefM: { value: new THREE.Matrix4() } }; // o mesmo reflexo serve o piso todo e a água
export const vento = { uT: { value: 0 }, uPe: { value: new THREE.Vector3(0, -99, 0) } };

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
    if (grama) { // cada fio balança com o vento e se deita para longe de quem passa
      Object.assign(s.uniforms, vento);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform vec3 uPe;").replace("#include <begin_vertex>", `#include <begin_vertex>
        vec3 raiz = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float q = position.y * position.y;
        vec2 foge = raiz.xz - uPe.xz; float d = length(foge);
        vec2 dobra = vec2(sin(uT * 1.7 + raiz.x * 0.9 + raiz.z * 0.6), cos(uT * 1.3 + raiz.z * 1.1)) * 0.28 + foge / max(d, 0.05) * 1.6 * smoothstep(0.95, 0.1, d);
        mat3 g = mat3(instanceMatrix); float alt = length(g[1]);
        transformed += (transpose(g) * vec3(dobra.x, -0.35 * dot(dobra, dobra), dobra.y)) * q * alt / vec3(dot(g[0], g[0]), alt * alt, dot(g[2], g[2]));`);
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);"); // o verso do fio não escurece
    }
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
