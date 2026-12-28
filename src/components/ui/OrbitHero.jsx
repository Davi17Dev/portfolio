// "Orbit Cards Hero" do 21st.dev (@floodesign), adaptado: sem fontes nem imagens embutidas (usa as do site),
// sem menu e sem avatares de exemplo. Um anel de painéis curvos (cards e capturas) gira em volta da foto.
// O palco tem 1440x981 e é escalado para a largura da seção; em telas estreitas a escala tem um mínimo e as laterais são cortadas.
import { useLayoutEffect, useRef } from "react";
import FundoOndas from "./FundoOndas.jsx";

const CSS = `
.oh{position:relative;width:100%;height:100vh;min-height:500px;overflow:hidden;background:var(--oh-bg)}
.oh .oh-fundo{position:absolute;inset:0;width:100%;height:100%}
.oh *{box-sizing:border-box;margin:0;padding:0}
.oh .oh-stage{position:absolute;left:var(--oh-x,0px);top:var(--oh-y,0px);width:1440px;height:981px;transform:scale(var(--oh-s,1));transform-origin:0 0;font-family:Figtree,system-ui,sans-serif;color:#141414;-webkit-font-smoothing:antialiased;line-height:normal;text-align:left}
.oh a{color:inherit;text-decoration:none}
.oh .abs{position:absolute}
.oh .kicker{left:0;right:0;top:92px;text-align:center;font-family:"IBM Plex Mono",monospace;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:#141414}
.oh .h1{left:0;right:0;top:128px;text-align:center;font-family:"Instrument Serif",serif;font-weight:400;color:#141414}
.oh .h1 span{display:block;font-size:112px;line-height:96px;letter-spacing:-.035em}
.oh .h1 .l2{font-style:italic}
.oh .sub{left:0;right:0;top:340px;text-align:center;font-size:18px;line-height:24px;color:rgba(20,20,20,.72)}
.oh .btn{top:404px;left:50%;height:50px;padding:0 26px;transform:translateX(-50%);border-radius:25px;display:flex;align-items:center;gap:10px;font-size:16px;font-weight:500;background:#141414;color:#f5f5f2;box-shadow:0 10px 24px -12px rgba(0,0,0,.5);z-index:2}
.oh .btn svg{width:12px;height:12px;transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.oh .btn:hover svg{transform:translateY(3px)}
.oh .btn:focus-visible{outline:3px solid #141414;outline-offset:4px}

.oh .scene{left:0;top:0;width:1440px;height:981px;perspective:1980px;perspective-origin:907px 928px;pointer-events:none}
.oh .world{position:absolute;inset:0;transform-style:preserve-3d}
.oh .man{position:absolute;max-width:none;transform:translateZ(0)}
.oh .ringwrap{position:absolute;left:729px;top:870px;width:0;height:0;transform-style:preserve-3d}
.oh .orb{position:absolute;left:0;top:0;transform-style:preserve-3d;transform:rotateX(15.7deg) rotateZ(-2.8deg)}
.oh .spin,.oh .pnl{position:absolute;left:0;top:0;transform-style:preserve-3d}
.oh .path{position:absolute;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(20,20,20,.22);clip-path:inset(0 0 50% 0)}
.oh .st{position:absolute;overflow:hidden}
.oh .pn{position:absolute;left:0;top:0;border-radius:14px;overflow:hidden}
.oh .pn.glass{background:linear-gradient(100deg,#efefed,#f8f8f7 42%,#e3e3e1);box-shadow:inset 0 0 0 1px #fff,inset 0 -14px 24px rgba(0,0,0,.04)}
.oh .pn.tile{background:#ccc center/cover no-repeat;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}
.oh .pn .ct{position:absolute;inset:0;transition:opacity .35s}
.oh .bk .pn .ct{opacity:0}
.oh .bk .pn,.oh .bk .pn.tile{background:#e6e6e3!important;box-shadow:none}
.oh .pn i{position:absolute;left:20px;top:50%;width:27px;height:27px;margin-top:-13.5px;border-radius:8px;background:#141414;color:#d9fd19;display:grid;place-items:center;font:600 13px/1 Figtree,sans-serif;font-style:normal}
.oh .pn b{position:absolute;left:58px;font-size:19.5px;font-weight:500;letter-spacing:-.02em;color:#191919;line-height:20px;white-space:nowrap}
.oh .pn small{position:absolute;left:58px;font-family:"IBM Plex Mono",monospace;font-size:10.4px;color:#6d6c69;white-space:nowrap}

.oh .card{position:absolute;border-radius:24px;background:#fdfdfc;box-shadow:0 0 0 1px rgba(0,0,0,.04),0 22px 40px -22px rgba(20,20,20,.35)}
.oh .cardL{left:110px;top:300px;width:211px;height:190px;transform:rotate(-6deg)}
.oh .cardR{left:1127px;top:386px;width:197px;height:180px;transform:rotate(8deg)}
.oh .card .float{position:absolute;inset:0;border-radius:inherit}
.oh .card .num{position:absolute;left:28px;top:24px;font-family:"Instrument Serif",serif;font-size:54px;line-height:54px;color:#141414}
.oh .card h4{position:absolute;left:30px;top:92px;font-size:17.5px;line-height:20.5px;font-weight:500;letter-spacing:-.02em}
.oh .card p{position:absolute;left:30px;top:136px;font-size:13.5px;line-height:17px;color:#8c8b88}
.oh .card .dot{position:absolute;left:30px;top:32px;width:30px;height:30px;border-radius:50%;background:#141414}
.oh .card .dot::after{content:"";position:absolute;inset:10px;border-radius:50%;background:#d9fd19;animation:oh-blink 1.6s ease-in-out infinite}
.oh .lines{left:0;top:0;width:1440px;height:981px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:rgba(20,20,20,.28);stroke-width:1.1}
.oh .lines .pulse{stroke:#141414;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:26 600;animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both}
.oh .lines .pulse.r{animation-delay:4.4s}
.oh .badge{left:1255px;top:165px;width:100px;height:100px}
.oh .badge .roda{width:100px;height:100px;animation:oh-spin 22s linear infinite}
.oh .badge text{font-family:"IBM Plex Mono",monospace;font-size:8.6px;letter-spacing:.16em;fill:#141414}
.oh .badge .star{position:absolute;left:35px;top:35px;width:30px;height:30px}
.oh .tl-line{left:84px;top:760px;width:29px;height:2px;background:rgba(20,20,20,.3)}
.oh .canto{left:84px;top:776px;font-size:15.5px;line-height:19.5px;color:rgba(20,20,20,.7)}
.oh .br-line{left:1224px;top:814px;width:28px;height:2px;background:rgba(20,20,20,.3)}
.oh .calm{left:1270px;top:808px;font-size:16px;line-height:19px;color:rgba(20,20,20,.7)}

@keyframes oh-rise{from{opacity:0;translate:0 18px;filter:blur(12px)}to{opacity:1;translate:0 0;filter:blur(0)}}
@keyframes oh-head{from{opacity:0;transform:translateY(70px) scale(.96);filter:blur(14px)}to{opacity:1;transform:none;filter:none}}
@keyframes oh-popL{from{opacity:0;transform:rotate(-16deg) translate(-30px,20px) scale(.86)}to{opacity:1;transform:rotate(-6deg)}}
@keyframes oh-popR{from{opacity:0;transform:rotate(18deg) translate(30px,20px) scale(.86)}to{opacity:1;transform:rotate(8deg)}}
@keyframes oh-floatA{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -9px;rotate:-1.2deg}}
@keyframes oh-floatB{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -8px;rotate:1.4deg}}
@keyframes oh-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@keyframes oh-pulse{0%{stroke-dashoffset:26;opacity:0}8%{opacity:1}55%{opacity:1}70%,100%{stroke-dashoffset:-330;opacity:0}}
@keyframes oh-spin{to{transform:rotate(360deg)}}
@keyframes oh-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.78) rotate(45deg)}}
@keyframes oh-blink{0%,100%{opacity:1}50%{opacity:.3}}
@keyframes oh-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes oh-ringin{from{transform:translateY(60px) scale(.72)}to{transform:none}}
@keyframes oh-facein{from{opacity:0}to{opacity:1}}

/* as entradas só rodam quando a seção aparece (classe .vista) */
.oh:not(.vista) .oh-stage *{animation-play-state:paused!important}
.oh .kicker{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .1s both}
.oh .h1 .l1{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .25s both}
.oh .h1 .l2{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .42s both}
.oh .sub{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .62s both}
.oh .btn{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .78s both}
.oh .man{animation:oh-head 1.5s cubic-bezier(.2,.8,.2,1) .45s both}
.oh .ringwrap{animation:oh-ringin 1.8s cubic-bezier(.2,.8,.2,1) .7s both}
.oh .st,.oh .path{animation:oh-facein 1.2s ease .9s both}
.oh .cardL{animation:oh-popL 1.1s cubic-bezier(.2,1.25,.35,1) 1.05s both}
.oh .cardR{animation:oh-popR 1.1s cubic-bezier(.2,1.25,.35,1) 1.2s both}
.oh .cardL .float{animation:oh-floatA 6s ease-in-out 2.2s infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out 2.6s infinite}
.oh .lines .base{stroke-dasharray:var(--len);animation:oh-draw 1.3s cubic-bezier(.5,0,.2,1) 1.5s both}
.oh .badge{animation:oh-pop .9s cubic-bezier(.2,1.3,.4,1) 1s both}
.oh .badge .star{animation:oh-twinkle 4s ease-in-out 2s infinite}
.oh .corner{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) 1.25s both}

.oh.still *{animation:none!important}
.oh.still .lines .pulse{display:none}
`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// conteúdo de um painel do anel: "card" (letra, título, linha), "tile" (imagem) ou "glass" (vidro vazio)
function inner(p, W, H) {
  if (p.tipo === "card")
    return '<div class="pn glass" style="width:' + W + "px;height:" + H + 'px"><div class="ct"><i>' + esc(p.letra) + "</i><b style=\"top:" + (H / 2 - 21) + 'px">' + esc(p.titulo) + '</b><small style="top:' + (H / 2 + 4) + 'px">' + esc(p.linha) + "</small></div></div>";
  if (p.tipo === "tile")
    return '<div class="pn tile" style="width:' + W + "px;height:" + H + "px;background-image:url(" + p.img + ");background-position:" + (p.pos || "50% 40%") + '"></div>';
  return '<div class="pn glass" style="width:' + W + "px;height:" + H + 'px"></div>';
}

const Seta = ({ d }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

export default function OrbitHero({ fundo = "#fbfaf7", kicker, titulo1, titulo2, sub, cta, ctaHref, foto, fotoAlt = "",
  paineis, cardL, cardR, selo, cantoEsq, cantoDir, ondas, segundosPorVolta = 46, id, ...resto }) {
  const root = useRef(null);
  const spinRef = useRef(null);

  // escala do palco: cabe na tela cheia (largura e altura), com mínimo de 0.5 (no celular as laterais ficam cortadas)
  useLayoutEffect(() => {
    const el = root.current;
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect, s = Math.max(Math.min(w / 1440, h / 981), 0.5);
      el.style.setProperty("--oh-s", String(s));
      el.style.setProperty("--oh-x", (w - 1440 * s) / 2 + "px");
      el.style.setProperty("--oh-y", Math.max(0, h - 981 * s) + "px"); // encostado embaixo, para a foto não terminar no ar
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // anel de painéis curvos: cada painel vira tiras verticais num cilindro de raio R, então ele dobra
  useLayoutEffect(() => {
    const rootEl = root.current, spin = spinRef.current;
    const parado = /[?&]still/.test(location.search) || matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootEl.classList.toggle("still", parado);
    const R = 339, MAXSTEP = 3.4, SPEED = 360 / segundosPorVolta, rad = Math.PI / 180;
    spin.innerHTML = "";
    const path = document.createElement("div");
    path.className = "path";
    path.style.cssText = "width:" + 2 * (R + 3) + "px;height:" + 2 * (R + 3) + "px;left:" + -(R + 3) + "px;top:" + -(R + 3) + "px;transform:translateY(-52px) rotateX(90deg)";
    spin.parentNode.insertBefore(path, spin);
    const lista = paineis.map((p) => {
      const { ang: phi, arco: arc, y, alt: H } = p, n = Math.ceil(arc / MAXSTEP), d = arc / n,
        W = R * arc * rad, slice = W / n, chord = 2 * R * Math.sin((d * rad) / 2) + 1.2, el = document.createElement("div");
      let html = "";
      el.className = "pnl";
      for (let i = 0; i < n; i++) {
        const a = phi - arc / 2 + d * (i + 0.5);
        html += '<div class="st" style="width:' + chord.toFixed(2) + "px;height:" + H + "px;left:" + (-chord / 2).toFixed(2) + "px;top:" + (y - H / 2) + "px;transform:rotateY(" + a.toFixed(3) + "deg) translateZ(" + (R * Math.cos((d * rad) / 2)).toFixed(2) + 'px)"><div style="position:absolute;top:0;left:' + (-(i * slice) - (chord - slice) / 2).toFixed(2) + 'px">' + inner(p, W.toFixed(1), H) + "</div></div>";
      }
      el.innerHTML = html;
      spin.appendChild(el);
      return { el, phi, back: null };
    });
    const place = (a) => {
      spin.style.transform = "rotateY(" + a.toFixed(2) + "deg)";
      lista.forEach((p) => { const b = Math.cos(((p.phi + a) * Math.PI) / 180) < 0.02; if (b !== p.back) { p.back = b; p.el.classList.toggle("bk", b); } });
    };
    place(0);

    // só gira (e só começa as entradas) quando a seção está na tela
    let raf = 0, ang = 0, antes = 0, visivel = false;
    const f = (agora) => { ang += ((agora - antes) / 1000) * SPEED; antes = agora; place(ang); raf = requestAnimationFrame(f); };
    const io = new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting;
      if (visivel) rootEl.classList.add("vista");
      cancelAnimationFrame(raf);
      if (visivel && !parado) { antes = performance.now(); raf = requestAnimationFrame(f); }
    });
    io.observe(rootEl);
    return () => { io.disconnect(); cancelAnimationFrame(raf); path.remove(); };
  }, [paineis, segundosPorVolta]);

  return (
    <section ref={root} id={id} className="oh" style={{ "--oh-bg": fundo }} {...resto}>
      <style>{CSS}</style>
      {ondas && <FundoOndas className="oh-fundo" fundo={fundo} cor={ondas} />}
      <div className="oh-stage">
        {kicker && <p className="abs kicker">{kicker}</p>}
        <h2 className="abs h1"><span className="l1">{titulo1}</span><span className="l2">{titulo2}</span></h2>
        <p className="abs sub">{sub.split("\n").map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</p>
        {cta && <a className="abs btn" href={ctaHref} onClick={(ev) => { ev.preventDefault(); document.querySelector(ctaHref)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}>{cta} <Seta d="M6 1.5v9M2.5 7L6 10.5 9.5 7" /></a>}

        <svg className="abs lines" viewBox="0 0 1440 981" aria-hidden="true">
          <path className="base" style={{ "--len": "240" }} d="M219 482C219 640 262 782 420 812" />
          <path className="base" style={{ "--len": "230" }} d="M1216 562C1214 700 1176 822 1016 852" />
          <path className="pulse" d="M219 482C219 640 262 782 420 812" />
          <path className="pulse r" d="M1216 562C1214 700 1176 822 1016 852" />
        </svg>
        <div className="abs scene"><div className="world">
          <img className="man" src={foto.src} alt={fotoAlt} style={foto.style} />
          <div className="ringwrap"><div className="orb"><div className="spin" ref={spinRef} /></div></div>
        </div></div>

        {cardL && <div className="card cardL"><div className="float"><span className="num">{cardL.num}</span><h4>{cardL.titulo}</h4><p>{cardL.texto}</p></div></div>}
        {cardR && <div className="card cardR"><div className="float"><span className="dot" /><h4>{cardR.titulo}</h4><p>{cardR.texto}</p></div></div>}

        {selo && <div className="abs badge" aria-hidden="true">
          <svg className="roda" viewBox="0 0 100 100"><defs><path id="oh-circ" d="M50 50m-40 0a40 40 0 1 1 80 0a40 40 0 1 1 -80 0" /></defs>
            <text><textPath href="#oh-circ" textLength="248">{selo}</textPath></text></svg>
          <svg className="star" viewBox="-15 -15 30 30"><path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" fill="#141414" /></svg>
        </div>}

        {cantoEsq && <><span className="abs tl-line corner" /><p className="abs canto corner">{cantoEsq}</p></>}
        {cantoDir && <><span className="abs br-line corner" /><p className="abs calm corner">{cantoDir}</p></>}
      </div>
    </section>
  );
}
