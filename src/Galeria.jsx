import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Galeria de projetos em 3D (CSS 3D): os mesmos cards em três formas, hélice, anel e esfera.
 * Gira sozinha devagar; arrastar gira com inércia; Tab ou clique traz o card para a frente.
 * A rodinha do mouse continua rolando a página (nada de prender o scroll).
 *
 * Cada projeto tem capturas de tela de verdade (public/projetos), escolhidas para mostrar
 * a parte que mais chama atenção de cada um. Os cards se revezam entre os projetos e as capturas.
 */
const BASE = import.meta.env.BASE_URL + "projetos/";
const PROJETOS = [
  { id: "buzz", nome: "Buzz Codex · Marketplace Rural", tipo: "TCC · Web", cor: "#4ade80",
    imgs: ["buzz-codex-1", "buzz-codex-2", "buzz-codex-3"], link: "https://buzzcodex.com.br",
    alt: ["Página inicial do Marketplace Rural", "As seis categorias de produtos do campo", "A área para compradores"],
    texto: "Produtores rurais e compradores negociam direto, sem atravessador. Fui o Full Stack de uma equipe de 5: PHP, MySQL e um site que está no ar." },
  { id: "fazenda", nome: "Fazenda IoT", tipo: "TCC · IoT · 3D", cor: "#a3e635",
    imgs: ["fazenda-1", "fazenda-2"], link: null,
    alt: ["A fazenda em 3D com estufa, silo e plantação", "O painel com os 13 sensores ao lado da fazenda"],
    texto: "Uma fazenda em 3D que reage aos sensores de um ESP32: solo, estufa, silo e trator, ao vivo, dentro do Marketplace." },
  { id: "catalogo", nome: "Catálogo Mary Kay", tipo: "Web", cor: "#f472b6",
    imgs: ["catalogo-1", "catalogo-2"], link: "https://davi17dev.github.io/catalogo/",
    alt: ["A Bela, mascote do catálogo, explicando como pedir", "A vitrine de maquiagem com preços"],
    texto: "Um problema da minha mãe e a solução que eu construí para ela: a cliente monta o pedido e manda pelo WhatsApp." },
  { id: "rpg", nome: "Mesa de RPG ao vivo", tipo: "Tempo real", cor: "#f97316",
    imgs: ["rpg-1", "rpg-2"], link: "https://vigilarpg.netlify.app",
    alt: ["A tela da TV com o mapa, os tokens e a vida de cada personagem", "A abertura: soprar a vela para começar"],
    texto: "Sem orçamento para o app que a gente queria, criamos o nosso: celular dos jogadores, painel do mestre e a TV, sincronizados." },
  { id: "portfolio", nome: "Este portfólio", tipo: "Web · 3D", cor: "#38bdf8",
    imgs: ["portfolio-1", "portfolio-3", "portfolio-4"], link: null,
    alt: ["O Davi em Lego, montado por estrelas", "O Davi 2D que nasce da constelação", "O Davi em Funko Pop"],
    texto: "Partículas, uma constelação, um Lego que explode e um Funko, feitos com React, three.js e GSAP." },
];
const N = 18; // cards na hélice: os projetos se revezam, cada vez com outra captura
const FORMAS = [
  { id: "helice", nome: "Hélice" },
  { id: "anel", nome: "Anel" },
  { id: "esfera", nome: "Esfera" },
];

// onde fica o card i em cada forma: ângulo em volta do eixo (graus), altura e inclinação
function posicao(forma, i, R) {
  if (forma === "helice") {
    const passo = 40;
    return { a: i * passo, y: (i - (N - 1) / 2) * Math.max(24, R * 0.09), x: 0, r: R };
  }
  if (forma === "anel") return { a: (i * 360) / N, y: 0, x: 0, r: R * 1.7 };
  // esfera: pontos espalhados por igual (espiral de Fibonacci)
  const lat = Math.asin(1 - (2 * (i + 0.5)) / N) * (180 / Math.PI);
  return { a: i * 137.508, y: 0, x: lat, r: R * 0.95 };
}

export default function Galeria() {
  const [forma, setForma] = useState("helice");
  const [atual, setAtual] = useState(0); // card na frente
  const [parado, setParado] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [R, setR] = useState(300);
  const giro = useRef(0); // graus
  const alvo = useRef(null); // giro que um clique pediu
  const vel = useRef(0);
  const arrasto = useRef(null);
  const palco = useRef();
  const anel = useRef();
  const cards = useRef([]);
  const paradoRef = useRef(parado);
  paradoRef.current = parado;

  const itens = useMemo(() => Array.from({ length: N }, (_, i) => {
    const p = PROJETOS[i % PROJETOS.length];
    const n = Math.floor(i / PROJETOS.length) % p.imgs.length;
    return { i, p, img: BASE + p.imgs[n] + ".webp", alt: p.alt[n] };
  }), []);
  const pos = useMemo(() => itens.map(({ i }) => posicao(forma, i, R)), [forma, R, itens]);
  const posRef = useRef(pos);
  posRef.current = pos;

  // raio segue o tamanho do palco
  useEffect(() => {
    const ajusta = () => setR(Math.max(118, Math.min(300, palco.current.clientWidth * 0.28)));
    ajusta();
    const ro = new ResizeObserver(ajusta);
    ro.observe(palco.current);
    return () => ro.disconnect();
  }, []);

  // giro: automático devagar, inércia depois de arrastar, e um card pedido vem para a frente
  useEffect(() => {
    let raf, ultimo = performance.now(), visivel = true;
    const io = new IntersectionObserver(([e]) => (visivel = e.isIntersecting));
    io.observe(palco.current);
    const quadro = (agora) => {
      const dt = Math.min(0.05, (agora - ultimo) / 1000);
      ultimo = agora;
      if (visivel) {
        if (alvo.current !== null) {
          const d = alvo.current - giro.current;
          giro.current += d * Math.min(1, dt * 6);
          if (Math.abs(d) < 0.1) alvo.current = null;
        } else if (!arrasto.current) {
          giro.current += vel.current * dt;
          vel.current *= Math.pow(0.04, dt); // a inércia acaba em ~1 s
          if (!paradoRef.current) giro.current -= 7 * dt;
        }
        anel.current.style.setProperty("--giro", `${giro.current}deg`);
        // cards de costas ficam apagados; o da frente é o "atual"
        let melhor = -2, qual = 0;
        posRef.current.forEach((p, i) => {
          const f = Math.cos(((p.a + giro.current) * Math.PI) / 180) * Math.cos((p.x * Math.PI) / 180);
          const el = cards.current[i];
          if (el) el.style.setProperty("--frente", f.toFixed(3));
          if (f > melhor) { melhor = f; qual = i; }
        });
        setAtual((v) => (v === qual ? v : qual));
      }
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  // arrastar com o mouse ou o dedo (na vertical o dedo continua rolando a página)
  const inicio = (e) => {
    arrasto.current = { x: e.clientX, t: performance.now(), moveu: false };
    alvo.current = null;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const a = arrasto.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    if (Math.abs(dx) > 3) a.moveu = true;
    const agora = performance.now();
    giro.current += dx * 0.35;
    vel.current = (dx * 0.35) / Math.max(0.008, (agora - a.t) / 1000);
    a.x = e.clientX;
    a.t = agora;
  };
  const fim = () => {
    if (arrasto.current && performance.now() - arrasto.current.t > 80) vel.current = 0;
    setTimeout(() => (arrasto.current = null), 0);
  };

  // traz o card i para a frente pelo caminho mais curto
  const trazer = (i) => {
    const a = posRef.current[i].a;
    let g = -a;
    g += Math.round((giro.current - g) / 360) * 360;
    alvo.current = g;
    vel.current = 0;
  };

  const { p, img: imgAtual, alt: altAtual } = itens[atual];
  return (
    <section id="projetos" className="projetos" aria-labelledby="projetos-h">
      <div className="wrap projetos-grade">
        <div className="projetos-texto">
          <p className="rotulo">Projetos</p>
          <h2 id="projetos-h">O que eu já construí. <span className="muted">Arraste para girar.</span></h2>
          <div className="formas" role="radiogroup" aria-label="Forma da galeria">
            {FORMAS.map((f) => (
              <button key={f.id} role="radio" aria-checked={forma === f.id} className="forma" onClick={() => setForma(f.id)}>
                {f.nome}
              </button>
            ))}
          </div>
          <div className="projeto-atual" aria-live="polite">
            <img className="projeto-foto" src={imgAtual} alt={altAtual} width="480" height="640" />
            <div>
              <p className="rotulo" style={{ color: p.cor }}>{p.tipo}</p>
              <h3>{p.nome}</h3>
              <p className="projeto-texto">{p.texto}</p>
              {p.link && (
                <a className="link-projeto" href={p.link} target="_blank" rel="noopener">Ver no ar ↗</a>
              )}
            </div>
          </div>
          <button className="btn btn--secundario" onClick={() => setParado(!parado)} aria-pressed={parado}>
            {parado ? "Girar sozinha" : "Pausar o giro"}
          </button>
        </div>

        <div
          className={`galeria galeria--${forma}`}
          ref={palco}
          onPointerDown={inicio}
          onPointerMove={move}
          onPointerUp={fim}
          onPointerCancel={fim}
        >
          <div className="galeria-eixo">
            <div className="galeria-anel" ref={anel}>
              {itens.map(({ i, p: pr, img }, k) => {
                const ps = pos[k];
                return (
                  <button
                    key={i}
                    ref={(el) => (cards.current[k] = el)}
                    className={`card3d ${k === atual ? "e-atual" : ""}`}
                    style={{
                      "--cor": pr.cor,
                      transform: `rotateY(${ps.a}deg) rotateX(${ps.x}deg) translateY(${ps.y}px) translateZ(${ps.r}px)`,
                    }}
                    aria-label={`${pr.nome}: ${pr.tipo}`}
                    onFocus={() => trazer(k)}
                    onClick={(e) => { if (arrasto.current?.moveu) e.preventDefault(); else trazer(k); }}
                  >
                    <img src={img} alt="" draggable={false} loading="lazy" decoding="async" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
