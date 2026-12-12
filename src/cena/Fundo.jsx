import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { VERDES } from "./paleta.js";

/**
 * A galáxia é uma personagem: cada partícula tem um lugar em cada "forma" e voa de uma para a outra.
 *   0 galáxia (abertura) → 1 quadro e lápis de estrelas (o lápis desenha a constelação do Davi 2D)
 *   → 2 bloco de Lego de estrelas girando ao lado do boneco → 3 o bloco passa por trás do boneco e vira a arminha
 *   que dá o tiro no Lego → 4 céu de estrelas (Funko).
 * Tudo em coordenadas da cena, para os alvos baterem com o HTML.
 */
const N = 6500;
const N_TIRO = 180; // partículas que viram o raio do tiro
const N_BLOCO = 2600; // partículas do bloco de Lego (e depois da arminha); o resto fica no céu
// segundos depois do gatilho: o bloco voa (voo), vira arma (forma), atira (disparo) e acerta (impacto)
export const TIRO = { voo: 1.0, forma: 1.6, disparo: 1.65, impacto: 1.95 };

// Bloco de Lego 2x4 (pontos na superfície), em unidades de "pino": 4 x 1,2 x 2, centro na origem
function pontosDoBloco(n) {
  const L = 4, A = 1.2, P = 2, rP = 0.3, hP = 0.22;
  const faces = [
    ["topo", L * P], ["base", L * P * 0.5], ["frente", L * A], ["tras", L * A], ["lado", P * A], ["lado2", P * A],
    ["pino", 8 * (Math.PI * rP * rP + 2 * Math.PI * rP * hP) * 1.6],
  ];
  const total = faces.reduce((a, [, w]) => a + w, 0);
  const out = new Float32Array(n * 3);
  const aresta = new Uint8Array(n); // 1 = estrela de contorno (mais forte)
  const r = Math.random;
  // contorno: as 12 arestas da caixa e as bordas dos 8 pinos (metade das estrelas), para o bloco ser lido de longe
  const ARESTAS = [];
  for (const y of [-A / 2, A / 2]) for (const z of [-P / 2, P / 2]) ARESTAS.push([[-L / 2, y, z], [L / 2, y, z]]);
  for (const x of [-L / 2, L / 2]) for (const z of [-P / 2, P / 2]) ARESTAS.push([[x, -A / 2, z], [x, A / 2, z]]);
  for (const x of [-L / 2, L / 2]) for (const y of [-A / 2, A / 2]) ARESTAS.push([[x, y, -P / 2], [x, y, P / 2]]);
  const nContorno = Math.floor(n * 0.55);
  for (let i = 0; i < nContorno; i++) {
    let px, py, pz;
    if (r() < 0.62) {
      const [a, b] = ARESTAS[(r() * ARESTAS.length) | 0];
      const q = r();
      px = a[0] + (b[0] - a[0]) * q; py = a[1] + (b[1] - a[1]) * q; pz = a[2] + (b[2] - a[2]) * q;
    } else {
      const k = (r() * 8) | 0;
      const cx = (k % 4) - 1.5, cz = (k < 4 ? -0.5 : 0.5);
      const ang = r() * Math.PI * 2;
      px = cx + Math.cos(ang) * rP; pz = cz + Math.sin(ang) * rP; py = A / 2 + (r() < 0.6 ? hP : 0);
    }
    out.set([px / L, py / L, pz / L], i * 3);
    aresta[i] = 1;
  }
  for (let i = nContorno; i < n; i++) {
    let x = r() * total, face = faces[0][0];
    for (const [nome, w] of faces) { if (x < w) { face = nome; break; } x -= w; }
    let px, py, pz;
    const u = r() - 0.5, v = r() - 0.5;
    if (face === "topo") { px = u * L; py = A / 2; pz = v * P; }
    else if (face === "base") { px = u * L; py = -A / 2; pz = v * P; }
    else if (face === "frente") { px = u * L; py = v * A; pz = P / 2; }
    else if (face === "tras") { px = u * L; py = v * A; pz = -P / 2; }
    else if (face === "lado") { px = L / 2; py = v * A; pz = u * P; }
    else if (face === "lado2") { px = -L / 2; py = v * A; pz = u * P; }
    else {
      // pinos: 2 fileiras de 4, cada um com tampa e lateral
      const k = (r() * 8) | 0;
      const cx = (k % 4) - 1.5, cz = (k < 4 ? -0.5 : 0.5);
      const a = r() * Math.PI * 2;
      if (r() < 0.45) { const rr = Math.sqrt(r()) * rP; px = cx + Math.cos(a) * rr; pz = cz + Math.sin(a) * rr; py = A / 2 + hP; }
      else { px = cx + Math.cos(a) * rP; pz = cz + Math.sin(a) * rP; py = A / 2 + r() * hP; }
    }
    out.set([px / L, py / L, pz / L], i * 3); // normalizado: comprimento 1
  }
  return { pts: out, aresta };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);

// pontos [u, v] (0..1) de uma imagem ou de um desenho em canvas
function pixels(fonte, w, h, filtro, base = [300, 180]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (typeof fonte === "function") {
    g.scale(w / base[0], h / base[1]);
    fonte(g);
  } else g.drawImage(fonte, 0, 0, w, h);
  const { data } = g.getImageData(0, 0, w, h);
  const pts = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (filtro(data[i], data[i + 1], data[i + 2], data[i + 3])) pts.push([x / w, y / h]);
    }
  for (let i = pts.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
}

// pistola de raio de brinquedo (300 x 180), apontando para a direita: cano em u = 1, v ≈ 0,42
function desenharArma(g) {
  g.fillStyle = "#fff";
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  g.beginPath(); g.arc(78, 76, 30, 0, Math.PI * 2); g.fill(); // traseira redonda
  rr(70, 48, 165, 56, 26); // corpo
  g.beginPath(); g.arc(128, 50, 22, Math.PI, 0); g.fill(); // cúpula
  for (const x of [112, 146, 180]) rr(x, 38, 11, 76, 4); // anéis
  rr(232, 63, 52, 24, 6); // cano
  g.beginPath(); g.arc(286, 75, 12, 0, Math.PI * 2); g.fill(); // boca do cano
  g.beginPath(); g.moveTo(98, 100); g.lineTo(140, 100); g.lineTo(126, 168); g.lineTo(86, 168); g.closePath(); g.fill(); // cabo
  g.lineWidth = 7; g.strokeStyle = "#fff";
  g.beginPath(); g.arc(160, 108, 18, 0, Math.PI); g.stroke(); // guarda do gatilho
}

// lápis (60 x 300), ponta embaixo no meio
function desenharLapis(g) {
  g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(30, 300); g.lineTo(14, 250); g.lineTo(46, 250); g.closePath(); g.fill(); // ponta
  g.fillRect(12, 60, 36, 190); // corpo
  g.fillRect(10, 36, 40, 24); // anel de metal
  g.beginPath(); g.roundRect(12, 4, 36, 34, 10); g.fill(); // borracha
}

/**
 * estagio: ref da etapa do scroll.  lapis: ref com a ponta do lápis ({x, y}) ou null.
 * areas: { quadro, centro } na cena.  tiro: ref com a hora (performance.now()/1000) do tiro, ou 0.
 */
export default function Fundo({ estagio, areas, tiro, lapis, quadroFim }) {
  const { viewport, pointer } = useThree();
  const pontos = useRef();
  const paralaxe = useRef({ x: 0, y: 0 });
  const amostras = useMemo(() => ({
    arma: pixels(desenharArma, 150, 90, (r, g, b, a) => a > 128),
    lapis: pixels(desenharLapis, 30, 150, (r, g, b, a) => a > 128, [60, 300]),
  }), []);

  const W = viewport.width, H = viewport.height;
  const { quadro: ac, centro } = areas;

  const d = useMemo(() => {
    // galáxia (coordenadas da própria galáxia; a rotação é feita a cada quadro)
    const gal = new Float32Array(N * 3);
    const corGal = new Float32Array(N * 3);
    // estrelas um pouco mais claras: do branco esverdeado no miolo ao verde nas pontas
    const dentro = new THREE.Color(VERDES.brilho);
    const fora = new THREE.Color(VERDES.medio);
    const rnd = new Float32Array(N * 4);
    const ceu = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const raio = Math.pow(Math.random(), 0.7) * 14;
      const braco = (i % 3) * ((Math.PI * 2) / 3);
      const giro = raio * 0.45;
      const espalha = (Math.random() - 0.5) * (0.4 + raio * 0.12);
      gal.set([Math.cos(braco + giro) * raio + espalha, (Math.random() - 0.5) * (1.2 - raio * 0.04), Math.sin(braco + giro) * raio + espalha], i * 3);
      const c = dentro.clone().lerp(fora, raio / 14);
      corGal.set([c.r, c.g, c.b], i * 3);
      rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      // céu: estrelas soltas pela tela inteira, lá no fundo
      const z = -3 - Math.random() * 9;
      const k = 1 + -z / 7;
      ceu.set([(Math.random() - 0.5) * W * 1.15 * k, (Math.random() - 0.5) * H * 1.15 * k, z], i * 3);
    }
    const pos = new Float32Array(N * 3);
    const cor = new Float32Array(N * 3);
    const bloco = pontosDoBloco(N_BLOCO);
    return { gal, corGal, rnd, ceu, pos, cor, bloco, iniciado: false };
  }, [W, H]);

  const cores = useMemo(() => ({
    tinta: new THREE.Color(VERDES.brilho),
    lima: new THREE.Color(VERDES.lima),
    claro: new THREE.Color(VERDES.claro),
    folha: new THREE.Color(VERDES.folha),
    raio: new THREE.Color("#f7ffe0"),
  }), []);

  // alvos reutilizados a cada quadro
  const A = useMemo(() => new Float32Array(3), []);
  const B = useMemo(() => new Float32Array(3), []);
  const cA = useMemo(() => new THREE.Color(), []);
  const cB = useMemo(() => new THREE.Color(), []);
  const C = useMemo(() => new Float32Array(3), []);
  const cC = useMemo(() => new THREE.Color(), []);
  const cArma = useMemo(() => new THREE.Color(), []);
  // estrela redondinha com brilho (em vez de quadradinhos)
  const estrela = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 32;
    const g = cv.getContext("2d");
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.3, "rgba(255,255,255,.75)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(cv);
  }, []);

  useFrame((state, dtBruto) => {
    if (!pontos.current) return;
    const dt = Math.min(dtBruto, 0.1);
    const t = state.clock.elapsedTime;
    const e = estagio.current;
    const agora = performance.now() / 1000;
    const tt = tiro.current && e > 2.4 ? agora - tiro.current : -1;
    const { gal, corGal, rnd, ceu, pos, cor, bloco } = d;

    // paralaxe só da galáxia
    const px = paralaxe.current;
    px.x += (pointer.x * 0.35 - px.x) * Math.min(1, dt * 2.5);
    px.y += (-pointer.y * 0.2 - px.y) * Math.min(1, dt * 2.5);
    const spin = t * 0.05;
    const cs = Math.cos(spin), ss = Math.sin(spin);
    const ax = 0.85 + px.y, cax = Math.cos(ax), sax = Math.sin(ax);
    const ay = px.x, cay = Math.cos(ay), say = Math.sin(ay);
    const gx = -W * 0.27, gy = -1.2, gz = -9; // centro da galáxia: longe do retrato (que fica à direita)

    // pistola: à esquerda do Lego, apontando para ele
    const armaW = centro.altura * 0.42, armaH = armaW * 0.6;
    const armaX = centro.x - centro.altura * 0.66, armaY = centro.y + centro.altura * 0.05;
    const cano = [armaX + armaW / 2, armaY + armaH * (0.5 - 0.42)];
    const alvoTiro = [centro.x, centro.y + centro.altura * 0.08];
    // bloco de Lego: gira ao lado direito do boneco; no tiro, voa por trás dele até o lugar da arma
    const blocoL = centro.altura * 0.42;
    const blocoX = centro.x + centro.altura * 0.62, blocoY = centro.y + centro.altura * 0.12;
    const vooQ = tt >= 0 ? suave(clamp01(tt / TIRO.voo)) : 0; // 0 ao lado → 1 no lugar da arma
    const virarArma = tt >= 0 ? suave(clamp01((tt - TIRO.voo) / (TIRO.forma - TIRO.voo))) : 0;
    const bx = blocoX + (armaX - blocoX) * vooQ;
    const by = blocoY + (armaY - blocoY) * vooQ + Math.sin(Math.PI * vooQ) * centro.altura * 0.08;
    const bz = -Math.sin(Math.PI * vooQ) * centro.altura * 1.1; // passa por trás do boneco
    const giroB = t * 0.7 + vooQ * Math.PI * 2; // no voo ele dá uma volta a mais
    const cgb = Math.cos(giroB), sgb = Math.sin(giroB);
    const incl = 0.5, ci = Math.cos(incl), si = Math.sin(incl);
    const escB = blocoL * (1 - Math.sin(Math.PI * vooQ) * 0.15);
    const noBloco = (i, out) => {
      const j = (i % N_BLOCO) * 3;
      const x = bloco.pts[j] * escB, y = bloco.pts[j + 1] * escB, z = bloco.pts[j + 2] * escB;
      const x1 = x * cgb + z * sgb, z1 = -x * sgb + z * cgb; // gira em y
      const y2 = y * ci - z1 * si, z2 = y * si + z1 * ci; // inclina para ver o topo com os pinos
      out[0] = bx + x1;
      out[1] = by + y2;
      out[2] = bz + z2;
    };
    // quadro de estrelas (moldura dupla) e o lápis, que anda para onde a constelação mandar
    const qW = ac.altura * 0.8, qH = ac.altura;
    const lp = lapis?.current || { x: ac.x + qW * 0.55, y: ac.y + qH * 0.3 };
    const pH = qH * 0.42, pW = pH * 0.2;
    const ca = Math.cos(-0.6), sa = Math.sin(-0.6);

    // qual forma → qual forma, e quanto já andou (m: 0..1 do conjunto)
    let fA, fB, m;
    if (e <= 1) { fA = 0; fB = 1; m = clamp01(e / 0.97); }
    else if (e <= 2) { fA = 1; fB = 2; m = clamp01((e - 1) / 0.9); }
    else if (tt >= 0) {
      if (tt < TIRO.impacto) { fA = 2; fB = 3; m = 1; } // a forma 3 já faz o voo do bloco e a troca para arma
      else { fA = 3; fB = 4; m = clamp01((tt - TIRO.impacto - 0.1) / 0.9); }
    } else { fA = 2; fB = 4; m = clamp01(e - 2); }

    // céu: estrelas soltas pela tela inteira, piscando
    const ceuEm = (i, out, c) => {
      const i3 = i * 3;
      out[0] = ceu[i3];
      out[1] = ceu[i3 + 1];
      out[2] = ceu[i3 + 2];
      const pisca = 0.22 + 0.12 * Math.sin(t * (1 + rnd[i * 4] * 2) + i);
      c.setRGB(corGal[i3], corGal[i3 + 1], corGal[i3 + 2]).multiplyScalar(pisca);
    };
    // quanto o quadro já se desfez (0..1)
    const desfaz = e > 1.02 ? 1 : quadroFim?.current ? clamp01((agora - quadroFim.current - 0.15) / 1.4) : 0;

    // posição e cor de uma partícula numa forma
    const forma = (f, i, out, c) => {
      const i3 = i * 3, i4 = i * 4;
      if (f === 0) {
        const x = gal[i3], y = gal[i3 + 1], z = gal[i3 + 2];
        const x1 = x * cs + z * ss, z1 = -x * ss + z * cs;
        const y2 = y * cax - z1 * sax, z2 = y * sax + z1 * cax;
        out[0] = gx + x1 * cay + z2 * say;
        out[1] = gy + y2;
        out[2] = gz - x1 * say + z2 * cay;
        c.setRGB(corGal[i3], corGal[i3 + 1], corGal[i3 + 2]).multiplyScalar(0.62);
      } else if (f === 1) {
        const tipo = i % 100;
        // depois que o Davi pula, o quadro e o lápis se desfazem e voltam a ser céu
        const q = desfaz >= 1 ? 1 : suave(clamp01(desfaz * 1.5 - rnd[i4 + 2] * 0.5));
        if (tipo < 20 || (tipo < 32 && q < 1)) {
          if (tipo < 20) {
            // borda do quadro: estrelinhas espaçadas, piscando, algumas maiores
            let s = rnd[i4] * 2 * (qW + qH);
            let x, y;
            if (s < qW) { x = -qW / 2 + s; y = qH / 2; }
            else if ((s -= qW) < qH) { x = qW / 2; y = qH / 2 - s; }
            else if ((s -= qH) < qW) { x = qW / 2 - s; y = -qH / 2; }
            else { s -= qW; x = -qW / 2; y = -qH / 2 + s; }
            out[0] = ac.x + x + (rnd[i4 + 1] - 0.5) * qH * 0.01;
            out[1] = ac.y + y + (rnd[i4 + 3] - 0.5) * qH * 0.01;
            out[2] = 0;
            const grande = rnd[i4 + 3] > 0.93;
            const pisca = 0.55 + 0.45 * Math.sin(t * (1.5 + rnd[i4 + 1] * 3) + i);
            c.copy(grande ? cores.tinta : rnd[i4 + 1] > 0.5 ? cores.claro : cores.lima).multiplyScalar((grande ? 0.9 : 0.32) * pisca);
          } else {
            // lápis de estrelas: a ponta fica em lp
            const p = amostras.lapis[i % amostras.lapis.length];
            const lx = (p[0] - 0.5) * pW, ly = (1 - p[1]) * pH;
            out[0] = lp.x + lx * ca - ly * sa;
            out[1] = lp.y + lx * sa + ly * ca;
            out[2] = 0.1;
            const pisca = 0.7 + 0.3 * Math.sin(t * 2.5 + i);
            if (p[1] < 0.13) c.copy(cores.lima).multiplyScalar(0.5 * pisca);
            else if (p[1] < 0.2) c.copy(cores.claro).multiplyScalar(0.45 * pisca);
            else if (p[1] > 0.83) c.copy(cores.tinta).multiplyScalar((p[1] > 0.93 ? 0.85 : 0.4) * pisca);
            else c.copy(cores.folha).multiplyScalar(0.45 * pisca);
          }
          if (q > 0) {
            // voando para o céu
            ceuEm(i, C, cC);
            out[0] += (C[0] - out[0]) * q;
            out[1] += (C[1] - out[1]) * q;
            out[2] += (C[2] - out[2]) * q;
            c.lerp(cC, q);
          }
        } else ceuEm(i, out, c); // o resto da galáxia vira o céu de fundo
      } else if (f === 2) {
        // a galáxia vira um bloco de Lego de estrelas, girando ao lado do boneco (o resto vira céu)
        if (i >= N_BLOCO) { ceuEm(i, out, c); return; }
        noBloco(i, out);
        const pisca = 0.8 + 0.2 * Math.sin(t * (2 + rnd[i4] * 3) + i);
        const forte = bloco.aresta[i % N_BLOCO];
        c.copy(forte ? (rnd[i4 + 3] > 0.7 ? cores.tinta : cores.lima) : cores.folha).multiplyScalar((forte ? 0.62 : 0.14) * pisca);
      } else if (f === 3) {
        if (i >= N_BLOCO) { ceuEm(i, out, c); return; }
        if (i < N_TIRO && tt >= TIRO.disparo) {
          // o raio: sai do cano e acerta o peito do Lego
          const q = clamp01((tt - TIRO.disparo) / (TIRO.impacto - TIRO.disparo) - rnd[i4] * 0.25);
          out[0] = cano[0] + (alvoTiro[0] - cano[0]) * q;
          out[1] = cano[1] + (alvoTiro[1] - cano[1]) * q + (rnd[i4 + 1] - 0.5) * 0.06;
          out[2] = 0.3;
          c.copy(cores.raio).multiplyScalar(q > 0 && q < 1 ? 2 : 0.2);
        } else {
          // o bloco voa por trás do boneco e, chegando do outro lado, se desmonta na arminha
          noBloco(i, C);
          const p = amostras.arma[i % amostras.arma.length];
          const recuo = tt > TIRO.disparo ? Math.max(0, 1 - (tt - TIRO.disparo) / 0.25) * 0.12 : 0;
          const q = suave(clamp01(virarArma * 1.3 - rnd[i4 + 1] * 0.3));
          out[0] = C[0] + (armaX + (p[0] - 0.5) * armaW - recuo - C[0]) * q;
          out[1] = C[1] + (armaY + (0.5 - p[1]) * armaH - C[1]) * q;
          out[2] = C[2] + (0.2 - C[2]) * q;
          const pisca = 0.8 + 0.2 * Math.sin(t * (2 + rnd[i4] * 3) + i);
          const forte = bloco.aresta[i % N_BLOCO];
          c.copy(forte ? (rnd[i4 + 3] > 0.7 ? cores.tinta : cores.lima) : cores.folha).multiplyScalar((forte ? 0.62 : 0.14) * pisca).lerp(cArma.copy(cores.lima).multiplyScalar(1.05), q);
        }
      } else ceuEm(i, out, c);
    };

    // durante o tiro as partículas andam mais rápido (a arminha precisa se formar a tempo)
    const k = Math.min(1, dt * (tt >= 0 && tt < TIRO.impacto + 0.2 ? 14 : 6));
    const kLapis = Math.min(1, dt * 22); // o lápis acompanha a ponta sem atraso
    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const atraso = rnd[i * 4 + 2] * 0.4;
      const p = suave(clamp01((m * 1.4 - atraso) / 1.0));
      forma(fA, i, A, cA);
      forma(fB, i, B, cB);
      // no meio do voo, um redemoinho
      const voo = Math.sin(Math.PI * p) * 0.6;
      const ang = t * 1.5 + i;
      const hx = A[0] + (B[0] - A[0]) * p + Math.cos(ang) * voo;
      const hy = A[1] + (B[1] - A[1]) * p + Math.sin(ang) * voo * 0.6;
      const hz = A[2] + (B[2] - A[2]) * p;
      if (!d.iniciado) { pos[i3] = hx; pos[i3 + 1] = hy; pos[i3 + 2] = hz; }
      const kk = (fA === 1 || fB === 1) && i % 100 >= 20 && i % 100 < 32 && p > 0.95 ? kLapis : k;
      pos[i3] += (hx - pos[i3]) * kk;
      pos[i3 + 1] += (hy - pos[i3 + 1]) * kk;
      pos[i3 + 2] += (hz - pos[i3 + 2]) * kk;
      cA.lerp(cB, p);
      if (voo > 0.05) cA.lerp(cores.lima, voo * 0.5);
      cor[i3] = cA.r;
      cor[i3 + 1] = cA.g;
      cor[i3 + 2] = cA.b;
    }
    d.iniciado = true;
    const g = pontos.current.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={pontos} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={d.pos} count={N} itemSize={3} />
        <bufferAttribute attach="attributes-color" array={d.cor} count={N} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.085} map={estrela} transparent vertexColors depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
