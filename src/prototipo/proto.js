// Protótipo da nova abertura (14/12/2026). Página separada: não mexe no site atual.
// ?v=1|2|3 troca o fundo da abertura, ?f=1|2|3 troca a letra caligráfica.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { matrix3d } from "../secoes/homografia.js";
import { montarSobre } from "./sobre.jsx";
import "../tailwind.css"; // só as classes utilitárias (sem reset); o proto.css vem depois e sempre ganha
import "./proto.css";

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);
const q = new URLSearchParams(location.search);
const V = q.get("v") || "1", F = q.get("f") || "1";
document.body.dataset.v = V; document.body.dataset.f = F;
const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

// rolagem suave
const lenis = new Lenis();
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- mouse e cursor ----------
const mouse = { x: innerWidth / 2, y: innerHeight / 2, sx: innerWidth / 2, sy: innerHeight / 2, dentro: false };
const cursor = document.getElementById("cursor");
const cx = gsap.quickTo(cursor, "x", { duration: 0.18, ease: "power3" }), cy = gsap.quickTo(cursor, "y", { duration: 0.18, ease: "power3" });
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.dentro = true; cx(e.clientX); cy(e.clientY); });
document.addEventListener("pointerleave", () => (mouse.dentro = false));
document.querySelectorAll("a, .proj").forEach((el) => {
  el.addEventListener("pointerenter", () => cursor.classList.add("grande"));
  el.addEventListener("pointerleave", () => cursor.classList.remove("grande"));
});
// botões com ímã
document.querySelectorAll(".botao-ima").forEach((b) => {
  const bx = gsap.quickTo(b, "x", { duration: 0.4, ease: "power3" }), by = gsap.quickTo(b, "y", { duration: 0.4, ease: "power3" });
  b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * 0.35); by((e.clientY - r.top - r.height / 2) * 0.35); });
  b.addEventListener("pointerleave", () => { bx(0); by(0); });
});

// título: inclina e o brilho segue o mouse
const titulo = document.getElementById("titulo");
addEventListener("pointermove", (e) => {
  const r = titulo.getBoundingClientRect();
  const nx = (e.clientX - (r.left + r.width / 2)) / innerWidth, ny = (e.clientY - (r.top + r.height / 2)) / innerHeight;
  titulo.style.setProperty("--ry", `${nx * 10}deg`); titulo.style.setProperty("--rx", `${-ny * 10}deg`);
  titulo.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`); titulo.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
});
gsap.from(titulo, { opacity: 0, y: 40, filter: "blur(12px)", duration: 1.6, ease: "power3.out", delay: 0.2 });

// ---------- ruído 2D (value noise suavizado) ----------
const P = new Uint8Array(512); { const p = [...Array(256).keys()].sort(() => Math.random() - 0.5); for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const gr = (h, x, y) => ((h & 1) ? x : -x) + ((h & 2) ? y : -y);
function ruido(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
  const u = fade(x), v = fade(y), a = P[X] + Y, b = P[X + 1] + Y;
  const l1 = gr(P[a], x, y) + u * (gr(P[b], x - 1, y) - gr(P[a], x, y));
  const l2 = gr(P[a + 1], x, y - 1) + u * (gr(P[b + 1], x - 1, y - 1) - gr(P[a + 1], x, y - 1));
  return l1 + v * (l2 - l1);
}

// ---------- fundos da abertura ----------
const fundo = document.getElementById("fundo"), g = fundo.getContext("2d");
let W = 0, H = 0, dpr = 1;
function medirFundo() { dpr = Math.min(devicePixelRatio || 1, 2); W = fundo.clientWidth; H = fundo.clientHeight; fundo.width = W * dpr; fundo.height = H * dpr; }
medirFundo(); addEventListener("resize", medirFundo);

// v1: linhas de relevo (curvas de nível) que se deformam em volta do mouse
const COLS = 120;
function fundoRelevo(t) {
  const cols = COLS, rows = Math.round((COLS * H) / W), sx = W / (cols - 1), sy = H / (rows - 1);
  const f = new Float32Array(cols * rows), mx = mouse.sx, my = mouse.sy;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * sx, y = j * sy, d2 = ((x - mx) ** 2 + (y - my) ** 2) / (W * 0.12) ** 2;
    f[j * cols + i] = ruido(i * 0.045 + t * 0.03, j * 0.045 - t * 0.02) * 1.2 + (mouse.dentro ? 0.9 * Math.exp(-d2) : 0);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const N = 14;
  for (let k = 0; k < N; k++) {
    const nivel = -0.7 + (k / N) * 1.9;
    g.beginPath();
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = f[j * cols + i], b = f[j * cols + i + 1], c = f[(j + 1) * cols + i + 1], d = f[(j + 1) * cols + i];
      const idx = (a > nivel) | ((b > nivel) << 1) | ((c > nivel) << 2) | ((d > nivel) << 3);
      if (idx === 0 || idx === 15) continue;
      const x0 = i * sx, y0 = j * sy, lerp = (p, q2) => (nivel - p) / (q2 - p);
      const top = [x0 + sx * lerp(a, b), y0], rig = [x0 + sx, y0 + sy * lerp(b, c)], bot = [x0 + sx * lerp(d, c), y0 + sy], lef = [x0, y0 + sy * lerp(a, d)];
      const seg = { 1: [lef, top], 2: [top, rig], 3: [lef, rig], 4: [rig, bot], 5: [lef, top, rig, bot], 6: [top, bot], 7: [lef, bot],
        8: [bot, lef], 9: [top, bot], 10: [top, rig, bot, lef], 11: [rig, bot], 12: [rig, lef], 13: [top, rig], 14: [lef, top] }[idx];
      for (let s = 0; s < seg.length; s += 2) { g.moveTo(seg[s][0], seg[s][1]); g.lineTo(seg[s + 1][0], seg[s + 1][1]); }
    }
    const perto = k === Math.floor(N * 0.85);
    g.strokeStyle = perto ? "rgba(143,211,255,0.35)" : `rgba(236,231,223,${0.06 + 0.06 * (k % 3 === 0)})`;
    g.lineWidth = 1; g.stroke();
  }
}

// v2: grade de pontos que foge do mouse e acende perto dele
function fundoPontos() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const passo = 28, R = 170;
  for (let y = passo / 2; y < H; y += passo) for (let x = passo / 2; x < W; x += passo) {
    const dx = x - mouse.sx, dy = y - mouse.sy, d = Math.hypot(dx, dy), k = mouse.dentro ? Math.max(0, 1 - d / R) : 0;
    const px = x + (dx / (d || 1)) * k * k * 26, py = y + (dy / (d || 1)) * k * k * 26;
    g.fillStyle = k > 0 ? `rgba(${Math.round(236 - 93 * k)},${Math.round(231 - 20 * k)},${Math.round(223 + 32 * k)},${0.16 + 0.7 * k})` : "rgba(236,231,223,0.13)";
    g.beginPath(); g.arc(px, py, 1.1 + 1.6 * k, 0, 6.283); g.fill();
  }
}

// v3: aurora suave + luz que revela uma grade fina sob o mouse
function fundoAurora(t) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const blobs = [[0.25, 0.3, "40,70,110"], [0.75, 0.65, "70,50,40"], [0.55, 0.2, "30,60,80"]];
  blobs.forEach(([bx, by, c], i) => {
    const x = W * (bx + 0.06 * Math.sin(t * 0.21 + i * 2)), y = H * (by + 0.06 * Math.cos(t * 0.17 + i)), r = Math.max(W, H) * 0.45;
    const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(${c},0.55)`); gg.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gg; g.fillRect(0, 0, W, H);
  });
  if (mouse.dentro) {
    g.save(); const r = 260, gg = g.createRadialGradient(mouse.sx, mouse.sy, 0, mouse.sx, mouse.sy, r);
    gg.addColorStop(0, "rgba(143,211,255,0.35)"); gg.addColorStop(1, "rgba(143,211,255,0)");
    g.strokeStyle = gg; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x < W; x += 40) { g.moveTo(x, mouse.sy - r); g.lineTo(x, mouse.sy + r); }
    for (let y = 0; y < H; y += 40) { g.moveTo(mouse.sx - r, y); g.lineTo(mouse.sx + r, y); }
    g.stroke(); g.restore();
  }
}
const desenhaFundo = { 1: fundoRelevo, 2: fundoPontos, 3: fundoAurora }[V] || fundoRelevo;
let visivel = true;
new IntersectionObserver(([e]) => (visivel = e.isIntersecting)).observe(document.getElementById("abertura"));
gsap.ticker.add((time) => {
  mouse.sx += (mouse.x - mouse.sx) * 0.12; mouse.sy += (mouse.y - mouse.sy) * 0.12;
  if (visivel) desenhaFundo(reduz ? 0 : time);
});

// ---------- quadros (sequência de imagens) ----------
function sequencia(prefixo, n) {
  const imgs = new Array(n).fill(null);
  const ordem = []; const visto = new Set();
  for (const passo of [8, 4, 2, 1]) for (let k = 0; k < n; k += passo) if (!visto.has(k)) { visto.add(k); ordem.push(k); }
  let prox = 0; const aoCarregar = [];
  const um = (k) => new Promise((ok) => { const im = new Image(); im.src = `${prefixo}${String(k + 1).padStart(3, "0")}.webp`; im.decode().then(() => { imgs[k] = im; aoCarregar.forEach((f) => f()); ok(); }, ok); });
  const fila = async () => { while (prox < ordem.length) await um(ordem[prox++]); };
  for (let i = 0; i < 6; i++) fila();
  return { imgs, aoCarregar, perto(i) { for (let k = 0; k < n; k++) { const im = imgs[i - k] || imgs[i + k]; if (im) return im; } return null; } };
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const faixa = (p, a, b) => clamp((p - a) / (b - a));

// trecho preso: a seção é mais alta que o palco grudado (sticky no CSS) e a animação dura essa diferença
const preso = (sel) => { const s = document.querySelector(sel); return { trigger: s, start: "top top", end: () => "+=" + (s.offsetHeight - s.firstElementChild.offsetHeight) }; };

// ---------- 2. nome desenhado ----------
const tracos = gsap.utils.toArray(".nome .t");
gsap.set(tracos, { drawSVG: "0%" });
const tlNome = gsap.timeline({ scrollTrigger: { ...preso("#assinatura"), scrub: 0.6 } });
tlNome.fromTo(".cartao", { scale: 1.35, borderRadius: 0 }, { scale: 1, borderRadius: 6, ease: "none", duration: 0.25 }, 0)
  .fromTo(".faixa-a span", { xPercent: 0 }, { xPercent: -45, ease: "none", duration: 1 }, 0)
  .fromTo(".faixa-b span", { xPercent: -45 }, { xPercent: 0, ease: "none", duration: 1 }, 0);
let t0 = 0.2;
const pesos = tracos.map((p) => p.getTotalLength());
const total = pesos.reduce((a, b) => a + b, 0);
tracos.forEach((p, i) => { const d = (pesos[i] / total) * 0.65; tlNome.to(p, { drawSVG: "100%", ease: "none", duration: d }, t0); t0 += d; });

// ---------- 3. Funko ----------
const fc = document.getElementById("funkoCanvas"), fg = fc.getContext("2d");
const seqF = sequencia("./proto/funko/a", 60);
let funkoP = 0, funkoUlt = -1;
function desenharFunko(force) {
  const i = Math.round(clamp(funkoP < 0.5 ? (funkoP / 0.5) * (39 / 59) : 39 / 59 + ((funkoP - 0.5) / 0.32) * (20 / 59)) * 59);
  if (i === funkoUlt && !force) return;
  const im = seqF.perto(i); if (!im) return; funkoUlt = i;
  const s = fc.clientWidth * Math.min(devicePixelRatio, 2);
  if (fc.width !== s) { fc.width = s; fc.height = s; }
  fg.clearRect(0, 0, s, s); fg.drawImage(im, 0, 0, s, s);
}
seqF.aoCarregar.push(() => desenharFunko(true));
const caixa = document.querySelector(".funko-caixa");
// Onde o Funko termina: mede os projetos já posicionados e usa o espaço que sobra,
// ao lado deles (tela larga) ou em cima (tela estreita), para nunca ficar por baixo dos banners.
const projetos = document.getElementById("projetos");
const alvo = { left: 0, top: 0, width: 0 };
function medirFinal() {
  const { clientWidth: W, clientHeight: H } = projetos.parentElement;
  projetos.classList.remove("empilhado");
  const livre = projetos.offsetLeft - 24; // espaço à esquerda dos projetos
  if (livre >= 320) {
    Object.assign(alvo, { left: livre / 2 + 12, top: H * 0.55, width: Math.min(H * 0.62, 600, livre * 0.95) });
  } else {
    projetos.classList.add("empilhado");
    const S = Math.max(90, Math.min(W * 0.6, projetos.offsetTop - 72)); // entre o topo (64px) e os projetos
    Object.assign(alvo, { left: W / 2, top: 64 + S / 2, width: S });
  }
}
medirFinal();
ScrollTrigger.addEventListener("refreshInit", medirFinal);
gsap.timeline({ scrollTrigger: { ...preso("#funko"), scrub: 0.5, invalidateOnRefresh: true,
  onUpdate: (st) => { funkoP = st.progress; desenharFunko(); } } })
  .fromTo("#balao1", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.08 }, 0.12)
  .to("#balao1", { opacity: 0, y: -20, duration: 0.06 }, 0.46)
  .to(caixa, { left: () => alvo.left, top: () => alvo.top, width: () => alvo.width, ease: "power2.inOut", duration: 0.3 }, 0.5)
  .to("#projetos", { opacity: 1, duration: 0.12 }, 0.72).from(".proj", { y: 40, opacity: 0, stagger: 0.03, duration: 0.1 }, 0.74)
  .to({}, { duration: 0.1 }, 0.9);

// ---------- 4. mesa e zoom na tela ----------
const mc = document.getElementById("mesaCanvas"), mg = mc.getContext("2d"), telaPc = document.getElementById("telaPc");
const seqM = sequencia("./proto/mesa/m", 60);
const IW = 1600, IH = 900;
const TELA = [[340.3, 141.0], [1074.0, 222.7], [358.1, 813.3], [1067.6, 631.1]]; // cantos da tela no último quadro (sup-esq, sup-dir, inf-esq, inf-dir)
let geo = null, mesaP = 0, mesaUlt = -1;
function medirMesa() {
  const { clientWidth: Wm, clientHeight: Hm } = mc.parentElement, d = Math.min(devicePixelRatio || 1, 2); // o palco, e não a janela: no celular a janela muda com a barra
  mc.width = Wm * d; mc.height = Hm * d;
  // tela em pé: mostra a cena inteira (900 px do quadro, centrados no PC e no Funko) em vez de cortar as laterais
  const retrato = Wm < Hm;
  const s = retrato ? Wm / 900 : Math.max(Wm / IW, Hm / IH);
  const ox = retrato ? Wm / 2 - 720 * s : (Wm - IW * s) / 2, oy = (Hm - IH * s) / 2;
  const cantos = TELA.map(([x, y]) => [ox + x * s, oy + y * s]);
  const O = [cantos.reduce((a, c) => a + c[0], 0) / 4, cantos.reduce((a, c) => a + c[1], 0) / 4];
  const dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wT = Math.max(dd(cantos[0], cantos[1]), dd(cantos[2], cantos[3])), hT = Math.max(dd(cantos[0], cantos[2]), dd(cantos[1], cantos[3]));
  geo = { Wm, Hm, d, s, ox, oy, cantos, O, S: Math.max(Wm / wT, Hm / hT) * 1.05, cheia: [[0, 0], [Wm, 0], [0, Hm], [Wm, Hm]] };
  mesaUlt = -1;
}
const FIM_Q = 0.62, ZOOM = [0.66, 0.98];
const zEase = gsap.parseEase("power2.inOut"), aEase = gsap.parseEase("power3.in");
const lerp = (a, b, f) => a + (b - a) * f;
function renderMesa() {
  if (!geo) return;
  const i = Math.round(clamp(mesaP / FIM_Q) * 59);
  if (i !== mesaUlt) { const im = seqM.perto(i); if (im) { mg.setTransform(geo.d, 0, 0, geo.d, 0, 0); mg.clearRect(0, 0, geo.Wm, geo.Hm); mg.drawImage(im, geo.ox, geo.oy, IW * geo.s, IH * geo.s); mesaUlt = i; } }
  const t = faixa(mesaP, ZOOM[0], ZOOM[1]), z = 1 + (geo.S - 1) * zEase(t), f = aEase(t);
  mc.style.transformOrigin = `${geo.O[0]}px ${geo.O[1]}px`; mc.style.transform = `scale(${z})`;
  const presos = geo.cantos.map(([x, y], k) => [lerp(geo.O[0] + (x - geo.O[0]) * z, geo.cheia[k][0], f), lerp(geo.O[1] + (y - geo.O[1]) * z, geo.cheia[k][1], f)]);
  telaPc.style.transform = matrix3d(geo.cheia, presos);
  telaPc.style.opacity = faixa(mesaP, 0.6, 0.66);
  document.body.classList.toggle("dentro", mesaP > 0.9); // a página de dentro tem o próprio menu
}
seqM.aoCarregar.push(() => { mesaUlt = -1; renderMesa(); });
medirMesa(); addEventListener("resize", () => { medirMesa(); renderMesa(); });
ScrollTrigger.create({ ...preso("#mesa"), scrub: true,
  onUpdate: (st) => { mesaP = st.progress; renderMesa(); }, onRefresh: () => { medirMesa(); renderMesa(); },
  // no fim do zoom a mesa some e aparece a página Sobre de verdade, que estava por baixo no mesmo lugar
  onLeave: () => { document.querySelector(".mesa-palco").style.visibility = "hidden"; }, onEnterBack: () => { document.querySelector(".mesa-palco").style.visibility = ""; } });

// ---------- 5. dentro do PC: a página Sobre ----------
montarSobre(document.getElementById("telaSobre"), document.getElementById("sobrePagina"));
