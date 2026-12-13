import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Sobre from "./Sobre.jsx";
import { matrix3d, autoteste } from "./homografia.js";
import { HERO, PLACEHOLDER, arquivo } from "../dados/hero.js";
import { gerarQuadros } from "../dados/quadrosProvisorios.js";

gsap.registerPlugin(ScrollTrigger);

// Linha do tempo, em fração do pin (o pin dura 5 telas de rolagem)
const FIM_QUADROS = 0.6; // 0 → 0.6: o vídeo anda (rosto → braços cruzados → giro → notebook)
const SUB = [0.14, 0.2]; // "Desenvolvedor full stack" entra
const PORTFOLIO = [0.52, 0.6]; // "Este é o meu portfólio." entra ao lado
const SAIDA = [0.7, 0.78]; // nome e textos saem
const ZOOM = [0.7, 1]; // a câmera entra na tela do notebook
const FLASH = [0.86, 0.93]; // clarão branco

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, f) => a + (b - a) * f;
const zoomEase = gsap.parseEase("power2.inOut");
const achataEase = gsap.parseEase("power3.in");

export default function Hero() {
  const secao = useRef(), palco = useRef(), canvas = useRef(), tela = useRef(), flash = useRef();
  const ui = useRef(), sub = useRef(), portfolio = useRef(), dica = useRef(), barra = useRef(), debugEl = useRef();
  const [pronto, setPronto] = useState(false);
  const debug = typeof location !== "undefined" && location.search.includes("debug");

  useEffect(() => {
    if (import.meta.env.DEV) autoteste();
    tela.current.inert = true;
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { N, IW, IH, TELA, FOCO_X, FOCO_Y, TELA_DESDE } = HERO;
    const quadros = new Array(N).fill(null);
    let geo = null, ultimo = -1, p = 0, vivo = true, st = null;

    function medir() {
      const W = palco.current.clientWidth, H = palco.current.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const c = canvas.current; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const s = Math.max(W / IW, H / IH), ox = (W - IW * s) * FOCO_X, oy = (H - IH * s) * FOCO_Y;
      const cantos = TELA.map(([x, y]) => [ox + x * s, oy + y * s]);
      const O = [cantos.reduce((a, q) => a + q[0], 0) / 4, cantos.reduce((a, q) => a + q[1], 0) / 4];
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const wT = Math.max(d(cantos[0], cantos[1]), d(cantos[2], cantos[3]));
      const hT = Math.max(d(cantos[0], cantos[2]), d(cantos[1], cantos[3]));
      geo = { W, H, dpr, s, ox, oy, cantos, O, S: Math.max(W / wT, H / hT) * 1.08, cheia: [[0, 0], [W, 0], [0, H], [W, H]] };
      ultimo = -1;
    }

    function desenhar(i) {
      let img = quadros[i];
      for (let k = 1; !img && k < N; k++) img = quadros[i - k] || quadros[i + k]; // o mais perto já carregado
      if (!img) return;
      const g = canvas.current.getContext("2d");
      g.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
      g.drawImage(img, geo.ox, geo.oy, IW * geo.s, IH * geo.s);
    }

    function render(prog) {
      p = prog; if (!geo) return;
      const i = Math.round(Math.min(1, p / FIM_QUADROS) * (N - 1));
      if (i !== ultimo && quadros.some(Boolean)) { desenhar(i); ultimo = i; }
      const t = suave(ZOOM[0], ZOOM[1], p), z = 1 + (geo.S - 1) * zoomEase(t), f = achataEase(t);
      canvas.current.style.transformOrigin = `${geo.O[0]}px ${geo.O[1]}px`;
      canvas.current.style.transform = `scale(${z})`;
      const presos = geo.cantos.map(([x, y], k) => [
        lerp(geo.O[0] + (x - geo.O[0]) * z, geo.cheia[k][0], f),
        lerp(geo.O[1] + (y - geo.O[1]) * z, geo.cheia[k][1], f),
      ]);
      tela.current.style.transform = matrix3d(geo.cheia, presos);
      tela.current.style.opacity = suave(TELA_DESDE, TELA_DESDE + 0.06, i / (N - 1));
      const sai = 1 - suave(SAIDA[0], SAIDA[1], p);
      ui.current.style.opacity = sai;
      sub.current.style.opacity = suave(SUB[0], SUB[1], p);
      portfolio.current.style.opacity = suave(PORTFOLIO[0], PORTFOLIO[1], p);
      portfolio.current.style.transform = `translateY(${12 * (1 - suave(PORTFOLIO[0], PORTFOLIO[1], p))}px)`;
      dica.current.style.opacity = 1 - suave(0, 0.03, p);
      barra.current.style.transform = `scaleX(${p})`;
      const pico = suave(FLASH[0], (FLASH[0] + FLASH[1]) / 2, p) - suave((FLASH[0] + FLASH[1]) / 2, FLASH[1], p);
      flash.current.style.opacity = 0.9 * pico;
      // a seção real só aparece quando a cópia já está no lugar dela (senão ela subiria por baixo do zoom)
      const real = document.getElementById("sobre");
      if (real && !reduz) real.style.visibility = p >= 0.999 ? "visible" : "hidden";
      if (debugEl.current) debugEl.current.textContent = `p ${p.toFixed(3)} · quadro ${i + 1}/${N} · zoom ${z.toFixed(2)}`;
    }

    async function carregar() {
      if (PLACEHOLDER) {
        (await gerarQuadros()).forEach((q, k) => (quadros[k] = q));
      } else {
        const ordem = []; const visto = new Set();
        for (const passo of [4, 2, 1]) for (let k = 0; k < N; k += passo) if (!visto.has(k)) { visto.add(k); ordem.push(k); }
        const um = (k) => new Promise((ok) => { const im = new Image(); im.src = arquivo(k); im.decode().then(() => { quadros[k] = im; ok(); }, ok); });
        await um(0); // o primeiro quadro antes de tudo
        if (!vivo) return;
        setPronto(true); ultimo = -1; render(p);
        let prox = 1;
        const fila = async () => { while (vivo && prox < ordem.length) { await um(ordem[prox++]); if (vivo) { ultimo = -1; render(p); } } };
        await Promise.all(Array.from({ length: 6 }, fila));
        return;
      }
      if (!vivo) return;
      setPronto(true); ultimo = -1; render(p);
    }

    medir();
    if (reduz) {
      render(0.66); // último quadro parado, com o texto
    } else {
      st = ScrollTrigger.create({
        trigger: secao.current, start: "top top", end: "+=500%", pin: true, scrub: true,
        onUpdate: (self) => render(self.progress), onRefresh: (self) => { medir(); render(self.progress); },
      });
      render(0);
    }
    carregar();
    let largura = innerWidth;
    const aoMudar = () => { if (innerWidth === largura && Math.abs(geo.H - palco.current.clientHeight) < 120) return; largura = innerWidth; medir(); render(p); };
    addEventListener("resize", aoMudar);
    return () => { vivo = false; removeEventListener("resize", aoMudar); st?.kill(); };
  }, []);

  return (
    <section className="hero" ref={secao} aria-label="Apresentação">
      <div className={`palco ${pronto ? "pronto" : ""}`} ref={palco}>
        <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />
        <div className="tela" ref={tela} aria-hidden="true"><Sobre copia /></div>
        <div className="flash" ref={flash} aria-hidden="true" />
        <div className="hero-ui" ref={ui}>
          <header className="nav">
            <span className="logo">DA</span>
            <nav className="menu mono" aria-label="Seções">
              <a href="#sobre" className="ativo">Sobre</a><span>/</span><a href="#versoes">Stack</a><span>/</span><a href="#versoes">Projetos</a><span>/</span><a href="#contato">Contato</a>
            </nav>
            <a className="btn-borda mono" href="#contato">Fale comigo ↗</a>
          </header>
          <h1 className="hero-nome">Davi <em>Antônio</em></h1>
          <p className="hero-sub" ref={sub}>Desenvolvedor full stack</p>
          <div className="hero-portfolio" ref={portfolio}>
            <p className="mono kicker">Portfólio · 2026</p>
            <p className="hero-portfolio-titulo">Este é o meu portfólio.</p>
            <p className="hero-portfolio-texto">Projetos, código e as várias versões de um desenvolvedor full stack. Continue rolando para entrar.</p>
          </div>
          <p className="hero-dica mono" ref={dica}>Role para conhecer ↓</p>
          {PLACEHOLDER && <p className="hero-aviso mono">Quadros provisórios · aguardando o vídeo</p>}
        </div>
        <div className="hero-barra" ref={barra} aria-hidden="true" />
        {debug && <p className="hero-debug mono" ref={debugEl} />}
      </div>
    </section>
  );
}
