// Prepara o modelo do palácio para o site: node ferramentas/palacio-leve.mjs entrada.glb pasta-de-saida
// palacio.glb (computador):   X_m = completo, um pedaço por material; X_longe = poucos triângulos, para ver de outro cômodo (LOD)
// palacio-leve.glb (celular): X_leve e X_leve_longe = tudo que é opaco num desenho só (lote), com o número do material em cada vértice
//                             e o segundo UV, da luz pronta; X_vidro = o que é transparente ou espelho
// Os desenhos de uma parte dividem os mesmos vértices.
// Posições em 16 bits, normais em 8 (KHR_mesh_quantization) e compressão meshopt.
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder as Enc } from "meshoptimizer/encoder";
import { MeshoptSimplifier as Sim } from "meshoptimizer/simplifier";
await Enc.ready; await Sim.ready;

const [, , ENTRA, PASTA] = process.argv, b = readFileSync(ENTRA), nj = b.readUInt32LE(12);
const g = JSON.parse(b.subarray(20, 20 + nj)), bin = b.subarray(28 + nj);
const TIPO = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ler = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TIPO[a.componentType], ini = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(bin.buffer.slice(ini, ini + a.count * N[a.type] * T.BYTES_PER_ELEMENT)); };
const VIDRO = /^(q1_teto|frasco|agua|espelho)$/; // estes têm desenho próprio no celular também

for (const CEL of [false, true]) {
// ---------- saída ----------
const s = { asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: g.materials, accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }, { byteLength: 0, extensions: { EXT_meshopt_compression: { fallback: true } } }],
  extensionsUsed: ["KHR_mesh_quantization", "EXT_meshopt_compression"], extensionsRequired: ["KHR_mesh_quantization", "EXT_meshopt_compression"] };
if (g.extensionsUsed) s.extensionsUsed.push(...g.extensionsUsed);
const pedacos = [];
function vista(dados, count, stride, mode, filter = "NONE") {
  const comp = Enc.encodeGltfBuffer(dados, count, stride, mode), B = s.buffers[0], F = s.buffers[1];
  const ext = { buffer: 0, byteOffset: B.byteLength, byteLength: comp.length, byteStride: stride, count, mode, ...(filter !== "NONE" && { filter }) };
  pedacos.push(comp); B.byteLength += comp.length; const sobra = (4 - (B.byteLength % 4)) % 4; if (sobra) { pedacos.push(new Uint8Array(sobra)); B.byteLength += sobra; }
  s.bufferViews.push({ buffer: 1, byteOffset: F.byteLength, byteLength: count * stride, ...(mode === "ATTRIBUTES" && { byteStride: stride }), target: mode === "ATTRIBUTES" ? 34962 : 34963, extensions: { EXT_meshopt_compression: ext } });
  F.byteLength += count * stride + ((4 - ((count * stride) % 4)) % 4);
  return s.bufferViews.length - 1;
}
const acessor = (o) => s.accessors.push(o) - 1;
const indice = (idx) => { const curto = idx.every((x) => x < 65535), d = curto ? new Uint16Array(idx) : new Uint32Array(idx); return acessor({ bufferView: vista(new Uint8Array(d.buffer), d.length, d.BYTES_PER_ELEMENT, "TRIANGLES"), componentType: curto ? 5123 : 5125, count: d.length, type: "SCALAR" }); };

const nomeMat = (p) => g.materials[p.material].name;
const conta = { completo: 0, longe: 0, vertices: 0 };
// prims: [{ material, pos, nor, uv, luz, idx }] -> nós prontos com os desenhos pedidos
function parte(nome, prims, { longe = 0, leve = 0 } = {}) {
  let nv = 0; for (const p of prims) { p.base = nv; nv += p.pos.length / 3; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), luz = new Float32Array(nv * 2), mat = new Uint8Array(nv * 4);
  prims.forEach((p, k) => { pos.set(p.pos, p.base * 3); nor.set(p.nor, p.base * 3); uv.set(p.uv, p.base * 2); if (p.luz) luz.set(p.luz, p.base * 2); for (let v = 0; v < p.pos.length / 3; v++) mat[(p.base + v) * 4] = k; });
  const desl = (p) => Uint32Array.from(p.idx, (x) => x + p.base);
  let cheios = prims.map(desl);
  // simplifica cada material com as bordas presas onde encosta em outro; erro em metros
  const menor = (idx, erro) => Sim.simplifyWithAttributes(idx, pos, 3, nor, 3, CEL ? [0.05, 0.05, 0.05] : [0.2, 0.2, 0.2], null, 0, erro, ["ErrorAbsolute", "Prune"])[0];
  leve = CEL && leve; let ralos = longe ? cheios.map((i) => menor(i, longe)) : [];
  if (leve) cheios = cheios.map((i) => menor(i, leve));
  // ordem boa para o cache da placa, igual nos três
  const lista = [...cheios, ...ralos], tudo = new Uint32Array(lista.reduce((t, i) => t + i.length, 0)); { let o = 0; for (const i of lista) { tudo.set(i, o); o += i.length; } }
  const [novo, unicos] = Enc.reorderMesh(tudo.slice(), true, true);
  const troca = (l) => l.map((i) => Uint32Array.from(i, (v) => novo[v]));
  const mexe = (a, n) => { const r = new a.constructor(unicos * n); for (let v = 0; v < nv; v++) if (novo[v] !== 0xffffffff) for (let k = 0; k < n; k++) r[novo[v] * n + k] = a[v * n + k]; return r; };
  cheios = troca(cheios); ralos = troca(ralos);
  const P = mexe(pos, 3), Nn = mexe(nor, 3), U = mexe(uv, 2), L = mexe(luz, 2), M = mexe(mat, 4), n = unicos;
  // posição: 16 bits com o passo da maior medida da parte
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const esc = Math.max(...hi.map((h, k) => h - lo[k])) || 1, q = new Uint16Array(n * 4); for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) q[v * 4 + k] = Math.round(((P[v * 3 + k] - lo[k]) / esc) * 65535);
  const o4 = new Float32Array(n * 4); for (let v = 0; v < n; v++) { o4.set(Nn.subarray(v * 3, v * 3 + 3), v * 4); }
  const l16 = new Uint16Array(L.length); L.forEach((x, k) => { l16[k] = Math.round(Math.min(1, Math.max(0, x)) * 65535); });
  const by = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const at = {
    POSITION: acessor({ bufferView: vista(by(q), n, 8, "ATTRIBUTES"), componentType: 5123, normalized: true, count: n, type: "VEC3", min: [0, 0, 0], max: hi.map((h, k) => Math.round(((h - lo[k]) / esc) * 65535)) }),
    NORMAL: acessor({ bufferView: vista(Enc.encodeFilterOct(o4, n, 4, 8), n, 4, "ATTRIBUTES", "OCTAHEDRAL"), componentType: 5120, normalized: true, count: n, type: "VEC3" }),
    TEXCOORD_0: acessor({ bufferView: vista(Enc.encodeFilterExp(U, n, 8, 13), n, 8, "ATTRIBUTES", "EXPONENTIAL"), componentType: 5126, count: n, type: "VEC2" }),
  };
  if (leve) at.TEXCOORD_1 = acessor({ bufferView: vista(by(l16), n, 4, "ATTRIBUTES"), componentType: 5123, normalized: true, count: n, type: "VEC2" });
  const soma = (l) => l.reduce((t, i) => t + i.length / 3, 0);
  const no = (sufixo, primitives) => { s.meshes.push({ name: nome + sufixo, primitives }); s.nodes.push({ name: nome + sufixo, mesh: s.meshes.length - 1, translation: lo, scale: [esc, esc, esc] }); return s.nodes.length - 1; };
  const porMaterial = (l) => prims.map((p, k) => [p, l[k]]).filter(([p, i]) => i.length && (!leve || VIDRO.test(nomeMat(p)))).map(([p, i]) => ({ attributes: at, indices: indice(i), material: p.material }));
  const nos = [], cheio = porMaterial(cheios); if (cheio.length) nos.push(no(leve ? "_vidro" : "_m", cheio));
  conta.completo += soma(cheios); conta.vertices += n;
  if (longe) { if (!leve) nos.push(no("_longe", porMaterial(ralos))); conta.longe += soma(ralos); }
  if (leve) {
    const at2 = { ...at, _MAT: acessor({ bufferView: vista(by(M), n, 4, "ATTRIBUTES"), componentType: 5121, count: n, type: "VEC4" }) };
    const junta = (l) => l.filter((_, k) => !VIDRO.test(g.materials[prims[k].material].name)).flatMap((i) => [...i]);
    const x = no("_leve", [{ attributes: at2, indices: indice(junta(cheios)), material: prims[0].material }]);
    s.nodes[x].extras = { materiais: prims.map((p) => [g.materials[p.material].name, ...(g.materials[p.material].pbrMetallicRoughness.baseColorFactor ?? [1, 1, 1]).slice(0, 3)]) }; nos.push(x);
    if (longe) { const y = no("_leve_longe", [{ attributes: at2, indices: indice(junta(ralos)), material: prims[0].material }]); s.nodes[y].extras = s.nodes[x].extras; nos.push(y); }
  }
  return nos;
}

// ---------- entrada ----------
const primsDe = (m) => g.meshes[m].primitives.map((p) => ({ material: p.material, pos: ler(p.attributes.POSITION), nor: ler(p.attributes.NORMAL), uv: ler(p.attributes.TEXCOORD_0), luz: p.attributes.TEXCOORD_1 !== undefined ? ler(p.attributes.TEXCOORD_1) : null, idx: ler(p.indices) }));
const corta = (prims, fica) => prims.map((p) => { // só os triângulos da região, com os vértices deles
  const mapa = new Map(), idx = []; for (let t = 0; t < p.idx.length; t += 3) { const v = [0, 1, 2].map((k) => p.idx[t + k]); if (fica(p, v)) for (const x of v) { if (!mapa.has(x)) mapa.set(x, mapa.size); idx.push(mapa.get(x)); } }
  const pega = (a, n) => { if (!a) return null; const r = new Float32Array(mapa.size * n); for (const [de, para] of mapa) for (let k = 0; k < n; k++) r[para * n + k] = a[de * n + k]; return r; };
  return { material: p.material, pos: pega(p.pos, 3), nor: pega(p.nor, 3), uv: pega(p.uv, 2), luz: pega(p.luz, 2), idx };
}).filter((p) => p.idx.length);
const meioZ = (p, v) => (p.pos[v[0] * 3 + 2] + p.pos[v[1] * 3 + 2] + p.pos[v[2] * 3 + 2]) / 3;
const imenso = (p, v) => { const n = nomeMat(p); if (n === "serra") return true; return n === "chao" && v.some((x) => Math.abs(p.pos[x * 3]) > 100); };

function copia(i) {
  const n = g.nodes[i]; if (CEL && n.name === "ciprestes") return -1; // no celular são impostores
  const { mesh, children, ...resto } = n, eu = s.nodes.push({ ...resto }) - 1, filhos = [];
  if (mesh !== undefined) {
    const p = primsDe(mesh), nome = n.name;
    if (/^quarto_/.test(nome)) filhos.push(...parte(nome, p, { longe: CEL ? 0.06 : 0.025, leve: 0.02 }));
    else if (nome === "casca") for (const [x, f] of [["casca_norte", (p, v) => meioZ(p, v) < 0], ["casca_sul", (p, v) => meioZ(p, v) >= 0]]) filhos.push(...parte(x, corta(p, f), { longe: CEL ? 0.06 : 0.025, leve: 0.025 }));
    else if (nome === "exterior") {
      for (const [x, f] of [["exterior_predio", (p, v) => !imenso(p, v) && meioZ(p, v) < 31], ["exterior_patio", (p, v) => !imenso(p, v) && meioZ(p, v) >= 31]]) filhos.push(...parte(x, corta(p, f), { longe: 0.08, leve: 0.03 }));
      filhos.push(...parte("terreno", corta(p, imenso), { leve: 0.0001 }));
    } else filhos.push(...parte(nome, p));
  }
  for (const c of children ?? []) filhos.push(copia(c, eu));
  if (filhos.length) s.nodes[eu].children = filhos;
  return eu;
}
s.scenes[0].nodes = g.scenes[0].nodes.map((i) => copia(i)).filter((i) => i >= 0);
let J = Buffer.from(JSON.stringify(s)); J = Buffer.concat([J, Buffer.alloc((4 - (J.length % 4)) % 4, 32)]);
const B = Buffer.concat(pedacos), cab = Buffer.alloc(20), cb = Buffer.alloc(8);
cab.write("glTF", 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + J.length + B.length, 8); cab.writeUInt32LE(J.length, 12); cab.writeUInt32LE(0x4e4f534a, 16); cb.writeUInt32LE(B.length, 0); cb.writeUInt32LE(0x004e4942, 4);
writeFileSync(`${PASTA}/${CEL ? "palacio-leve" : "palacio"}.glb`, Buffer.concat([cab, J, cb, B]));
console.log(CEL ? "celular:" : "computador:", Object.entries(conta).map(([k, v]) => k + " " + Math.round(v)).join(" | "), "|", (B.length / 1e6).toFixed(2), "MB +", (J.length / 1e3).toFixed(0), "kB de índice");
}
