import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

// Traço de caderno: tinta escura, papel claro, hachura nas roupas.
const TINTA = "#1b1a19";
const PAPEL = "#f6f1e6";
const PELE = "#f3dcc6";
const CABELO = "#2c2522";
const CALCA = "#6d7480";
const LIMA = "#a3e635";

const linha = { fill: "none", stroke: TINTA, strokeWidth: 2.3, strokeLinecap: "round", strokeLinejoin: "round" };
const contorno = { stroke: TINTA, strokeWidth: 2.6, strokeLinejoin: "round" };

/**
 * O Davi desenhado, estilo cartoon de rua (corpo inteiro).
 * ativo: aparece e se apresenta.  fala: texto do balão.
 * onDesenho(url): devolve uma imagem do desenho, usada para as partículas formarem o traço.
 */
export default function Caricatura({ ativo, fala, tchau, onDesenho }) {
  const raiz = useRef();
  const entrada = useRef();
  const susto = useRef(false);
  const saida = useRef();

  // ---------- foto do desenho (sem animações) para as partículas ----------
  useEffect(() => {
    const svg = raiz.current.querySelector("svg").cloneNode(true);
    svg.querySelectorAll("*").forEach((el) => {
      el.removeAttribute("style");
      if (!el.closest("pattern") && !el.closest("filter") && !el.hasAttribute("data-fixo")) el.removeAttribute("transform");
    });
    svg.removeAttribute("style");
    svg.setAttribute("width", "480");
    svg.setAttribute("height", "854");
    svg.querySelectorAll(".susto, .boca-o").forEach((el) => el.remove());
    const txt = new XMLSerializer().serializeToString(svg);
    onDesenho?.("data:image/svg+xml;charset=utf-8," + encodeURIComponent(txt));
  }, []);

  // ---------- entrada: surge, dá um pulinho e acena ----------
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".boneco", { opacity: 0, transformOrigin: "50% 100%" });
      gsap.set(".braco-aceno", { rotation: 0, svgOrigin: "164 218" });
      entrada.current = gsap
        .timeline({ paused: true })
        .to(".boneco", { opacity: 1, duration: 0.35, ease: "power1.out" })
        .fromTo(".boneco", { scaleY: 0.94, scaleX: 1.04 }, { scaleY: 1, scaleX: 1, duration: 0.6, ease: "elastic.out(1, .35)" }, "<")
        .to(".boneco", { y: -14, duration: 0.22, ease: "power2.out" }, "+=0.1")
        .to(".boneco", { y: 0, duration: 0.45, ease: "bounce.out" })
        .to(".braco-aceno", { rotation: -158, duration: 0.4, ease: "back.out(1.8)" }, "-=0.25")
        .to(".braco-aceno", { rotation: -136, duration: 0.2, yoyo: true, repeat: 3, ease: "sine.inOut" })
        .to(".braco-aceno", { rotation: 0, duration: 0.5, ease: "power2.inOut" });
    }, raiz);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const tl = entrada.current;
    if (!tl) return;
    if (ativo) {
      saida.current?.kill();
      tl.timeScale(1).play(0);
    } else {
      tl.pause();
      const $ = (s) => raiz.current.querySelector(s);
      saida.current = gsap.to($(".boneco"), { opacity: 0, y: 0, duration: 0.2 });
      gsap.set($(".braco-aceno"), { rotation: 0 });
    }
  }, [ativo]);

  // ---------- tchau: antes de virar Lego, ele acena se despedindo ----------
  useEffect(() => {
    if (!tchau || !ativo) return;
    const braco = raiz.current.querySelector(".braco-aceno");
    entrada.current?.pause();
    const tl = gsap
      .timeline()
      .to(braco, { rotation: -158, svgOrigin: "164 218", duration: 0.35, ease: "back.out(1.8)" })
      .to(braco, { rotation: -134, duration: 0.18, yoyo: true, repeat: 5, ease: "sine.inOut" })
      .to(braco, { rotation: 0, duration: 0.4, ease: "power2.inOut" });
    return () => tl.kill();
  }, [tchau, ativo]);

  // ---------- balão: abre depois do aceno e digita ----------
  useEffect(() => {
    const el = raiz.current.querySelector(".balao");
    const txt = raiz.current.querySelector(".balao-texto");
    gsap.killTweensOf(el); // cancela um balão que ainda ia abrir
    if (!ativo || !fala) {
      gsap.to(el, { scale: 0.6, opacity: 0, duration: 0.15 });
      return;
    }
    let i = 0, id;
    txt.textContent = "";
    gsap.fromTo(el, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(2.5)", delay: 0.7 });
    const atraso = setTimeout(() => {
      id = setInterval(() => {
        if (i > fala.length) return clearInterval(id);
        txt.textContent = fala.slice(0, i++);
      }, 35);
    }, 850);
    return () => { clearInterval(id); clearTimeout(atraso); gsap.killTweensOf(el); };
  }, [ativo, fala]);

  // ---------- vida: respirar, piscar, cabelo balançando ----------
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".tronco", { scaleY: 1.015, svgOrigin: "120 270", duration: 1.8, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(".cabeca", { rotation: 2.5, svgOrigin: "120 145", duration: 2.8, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(".franja", { rotation: -3, svgOrigin: "130 70", duration: 1.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
      const piscar = () => {
        if (!susto.current) gsap.to(".pupila", { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.07, yoyo: true, repeat: 1 });
        gsap.delayedCall(2.5 + Math.random() * 3, piscar);
      };
      gsap.delayedCall(2, piscar);
    }, raiz);
    return () => ctx.revert();
  }, []);

  // ---------- os olhos seguem o mouse ----------
  useEffect(() => {
    const mover = (e) => {
      const r = raiz.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.25);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 300);
      gsap.to(raiz.current.querySelectorAll(".pupila"), { x: (dx / d) * 2.6 * k, y: (dy / d) * 1.8 * k, duration: 0.3, overwrite: "auto" });
    };
    addEventListener("pointermove", mover);
    return () => removeEventListener("pointermove", mover);
  }, []);

  // ---------- susto: quando a pessoa rola rápido ----------
  useEffect(() => {
    const assustar = () => {
      if (!ativo || susto.current) return;
      susto.current = true;
      const $ = (s) => raiz.current.querySelector(s);
      const $$ = (s) => raiz.current.querySelectorAll(s);
      gsap.timeline({ onComplete: () => (susto.current = false) })
        .to($(".sobrancelhas"), { y: -5, duration: 0.12 }, 0)
        .to($$(".pupila"), { scale: 1.6, transformOrigin: "50% 50%", duration: 0.12 }, 0)
        .to($(".boca-sorriso"), { opacity: 0, duration: 0.1 }, 0)
        .to($(".boca-o"), { opacity: 1, duration: 0.12 }, 0)
        .to($(".boneco"), { y: -12, duration: 0.14, ease: "power2.out" }, 0)
        .to($(".boneco"), { y: 0, duration: 0.4, ease: "bounce.out" }, 0.14)
        .fromTo($(".susto"), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, transformOrigin: "0% 100%", duration: 0.2, ease: "back.out(3)" }, 0.04)
        .to($(".sobrancelhas"), { y: 0, duration: 0.3 }, 1.3)
        .to($$(".pupila"), { scale: 1, duration: 0.3 }, 1.3)
        .to($(".boca-o"), { opacity: 0, duration: 0.2 }, 1.3)
        .to($(".boca-sorriso"), { opacity: 1, duration: 0.2 }, 1.4)
        .to($(".susto"), { opacity: 0, duration: 0.2 }, 1.2);
    };
    addEventListener("davi:susto", assustar);
    return () => removeEventListener("davi:susto", assustar);
  }, [ativo]);

  return (
    <div className="caricatura" ref={raiz}>
      <div className="balao" style={{ opacity: 0 }}>
        <span className="balao-texto" />
      </div>
      <svg viewBox="0 0 240 427" role="img" aria-label="Davi desenhado: cabelo ondulado, óculos, bigode, camisa branca, gravata, calça larga e tênis">
        <defs>
          {/* traço tremido, de caneta, com contorno branco de adesivo */}
          <filter id="tremido" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale="2.2" result="tremido" />
            <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="grosso" />
            <feFlood floodColor="#ffffff" />
            <feComposite in2="grosso" operator="in" result="adesivo" />
            <feMerge>
              <feMergeNode in="adesivo" />
              <feMergeNode in="tremido" />
            </feMerge>
          </filter>
          <pattern id="hachura" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <line x1="0" y1="0" x2="0" y2="5" stroke={TINTA} strokeWidth="1.1" />
          </pattern>
          <pattern id="hachura-leve" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <line x1="0" y1="0" x2="0" y2="7" stroke={TINTA} strokeWidth=".8" opacity=".55" />
          </pattern>
        </defs>

        <g className="boneco">
          <ellipse cx="120" cy="419" rx="62" ry="5" fill="#000" opacity=".3" />

          <g filter="url(#tremido)">
          {/* pose solta: o corpo pende um pouco para um lado (data-fixo = não é animação) */}
          <g data-fixo transform="rotate(-2.5 120 413)">
            {/* ---------- calça larga ---------- */}
            <path d="M84 262 L156 262 Q164 320 171 397 L124 397 Q122 340 120 304 Q118 340 116 397 L69 397 Q76 320 84 262 Z" fill={CALCA} {...contorno} />
            <path d="M84 262 L156 262 Q164 320 171 397 L124 397 Q122 340 120 304 Q118 340 116 397 L69 397 Q76 320 84 262 Z" fill="url(#hachura)" opacity=".45" />
            <path d="M84 262 L156 262 L156 274 L84 274 Z" fill={CALCA} {...contorno} />
            <path d="M96 300 Q100 330 94 356 M108 286 Q112 300 110 318 M140 300 Q136 334 146 360 M152 326 Q158 346 154 364 M86 330 Q90 344 86 356" {...linha} strokeWidth="1.6" />
            {/* pano sobrando em cima do tênis */}
            <path d="M74 378 Q84 372 94 379 Q104 372 114 379 M73 388 Q86 382 98 389 Q108 384 115 389 M126 379 Q136 372 146 379 Q156 372 167 378 M125 389 Q138 383 150 389 Q160 384 169 388" {...linha} strokeWidth="1.5" />

            {/* ---------- tênis grandes ---------- */}
            <path d="M66 404 Q66 390 84 390 L112 390 Q122 393 122 405 L122 413 L66 413 Z" fill={PAPEL} {...contorno} />
            <g data-fixo transform="rotate(7 146 412)">
              <path d="M118 405 Q118 393 128 390 L156 390 Q174 390 174 404 L174 413 L118 413 Z" fill={PAPEL} {...contorno} />
              <path d="M119 407 L173 407" stroke={LIMA} strokeWidth="3" />
              <path d="M150 392 L160 396 M146 396 L156 400" {...linha} strokeWidth="1.5" />
            </g>
            <path d="M67 407 L121 407" stroke={LIMA} strokeWidth="3" />
            <path d="M84 396 L96 392 M88 400 L100 396" {...linha} strokeWidth="1.5" />

            {/* ---------- tronco ---------- */}
            <g className="tronco">
              {/* braço esquerdo com a mão no bolso */}
              <path d="M84 212 Q80 240 92 268" fill="none" stroke={TINTA} strokeWidth="15" strokeLinecap="round" />
              <path d="M84 212 Q80 240 92 268" fill="none" stroke={PELE} strokeWidth="10.5" strokeLinecap="round" />
              <path d="M84 266 Q94 262 102 268" {...linha} />

              {/* camisa social larga, por fora da calça */}
              <path d="M88 158 Q120 148 152 158 L172 214 L156 220 L155 273 Q138 266 120 271 Q102 277 85 268 L84 220 L68 214 Z" fill={PAPEL} {...contorno} />
              <path d="M96 252 Q104 258 112 253 M130 249 Q138 255 146 250 M100 232 Q106 237 111 234 M90 180 Q96 186 94 196" {...linha} strokeWidth="1.4" />
              <path d="M150 176 L154 268 M90 176 L86 268" fill="none" stroke="url(#hachura-leve)" strokeWidth="10" />
              <path d="M120 162 L120 271" {...linha} strokeWidth="1.6" />
              <circle cx="124" cy="196" r="1.6" fill={TINTA} /><circle cx="124" cy="222" r="1.6" fill={TINTA} /><circle cx="124" cy="248" r="1.6" fill={TINTA} />
              {/* bolso com um "</>" */}
              <path d="M132 186 L150 186 L150 204 L132 204 Z" fill="none" {...linha} strokeWidth="1.6" />
              <text x="141" y="199" textAnchor="middle" fontFamily="monospace" fontSize="8" fontWeight="700" fill={TINTA}>{"</>"}</text>
              {/* dobras da manga */}
              <path d="M70 210 L84 206 M74 200 L82 198" {...linha} strokeWidth="1.5" />

              {/* pescoço */}
              <path d="M112 136 L112 156 Q120 160 128 156 L128 136 Z" fill={PELE} {...contorno} />
              {/* gravata frouxa */}
              <path d="M114 156 L126 156 L124 166 L116 166 Z" fill={TINTA} />
              <path d="M116 166 L124 166 L130 226 L121 236 L113 224 Z" fill={TINTA} />
              {/* gola */}
              <path d="M108 150 L120 164 L104 172 L100 156 Z" fill={PAPEL} {...contorno} />
              <path d="M132 150 L120 164 L136 172 L140 156 Z" fill={PAPEL} {...contorno} />
            </g>

            {/* ---------- braço que acena (gira no ombro) ---------- */}
            {/* manga presa ao tronco; só o antebraço gira, a partir do cotovelo */}
            <path d="M152 160 L172 214 L156 222 L148 200 Z" fill={PAPEL} {...contorno} />
            <g className="braco-aceno">
              <path d="M163 218 Q168 242 162 266" fill="none" stroke={TINTA} strokeWidth="15" strokeLinecap="round" />
              <path d="M163 218 Q168 242 162 266" fill="none" stroke={PELE} strokeWidth="10.5" strokeLinecap="round" />
              <path d="M155 266 Q154 280 163 281 Q172 280 170 266 Z" fill={PELE} {...contorno} strokeWidth="2" />
              <path d="M160 271 L160 279 M165 271 L165 279" {...linha} strokeWidth="1.2" />
            </g>

            {/* ---------- cabeça (tombada para o outro lado) ---------- */}
            <g data-fixo transform="rotate(6 120 142) translate(3 0)">
            <g className="cabeca">
              {/* cabelo de trás */}
              <path d="M74 112 Q62 96 68 78 Q64 60 80 52 Q84 38 102 38 Q112 28 128 34 Q146 30 154 44 Q172 48 170 66 Q180 80 168 96 Q170 106 164 114 Q160 96 152 88 L90 88 Q80 98 74 112 Z" fill={CABELO} {...contorno} />
              {/* fios soltos para cima */}
              <path d="M110 36 Q106 26 114 20 M134 34 Q140 24 150 26 M80 54 Q72 48 74 40" {...linha} strokeWidth="2" />
              {/* orelhas */}
              <path d="M82 98 Q70 98 72 110 Q74 122 85 120" fill={PELE} {...contorno} />
              <path d="M158 98 Q170 98 168 110 Q166 122 155 120" fill={PELE} {...contorno} />
              {/* rosto */}
              <path d="M82 84 Q80 126 102 138 Q120 147 138 138 Q160 126 158 84 Z" fill={PELE} {...contorno} />

              {/* franja ondulada caindo para o lado */}
              <g className="franja">
                {/* mechas onduladas, com as pontas viradas, caindo sobre a testa */}
                <path d="M76 96 Q74 72 92 62 Q108 52 128 56 Q150 58 162 74 Q168 86 164 100 Q158 92 150 90 Q154 98 148 104 Q146 94 138 88 Q136 98 128 100 Q128 90 120 86 Q114 96 104 98 Q108 90 100 84 Q92 90 88 100 Q86 92 82 94 Q80 98 76 96 Z" fill={CABELO} {...contorno} />
                <path d="M90 72 Q100 62 112 66 Q120 70 128 64 M118 58 Q132 54 146 64 M98 80 Q108 74 116 80 M134 78 Q146 76 156 88 M84 64 Q90 52 104 46 M126 44 Q142 44 156 56" fill="none" stroke="#7a6d65" strokeWidth="1.5" strokeLinecap="round" />
              </g>

              {/* sobrancelhas */}
              <g className="sobrancelhas">
                <path d="M92 96 Q100 93 110 95" {...linha} strokeWidth="2.6" />
                <path d="M130 95 Q140 93 148 96" {...linha} strokeWidth="2.6" />
              </g>
              {/* olhos: pálpebra meio baixa e pupila, no estilo cartoon */}
              <path d="M95 104 Q103 101 111 104 M129 104 Q137 101 145 104" {...linha} strokeWidth="2" />
              <circle className="pupila" cx="103" cy="107.5" r="2.6" fill={TINTA} />
              <circle className="pupila" cx="137" cy="107.5" r="2.6" fill={TINTA} />
              {/* óculos retangulares */}
              <g fill="none" stroke={TINTA} strokeWidth="2.4" strokeLinejoin="round">
                <rect x="89" y="98" width="27" height="17" rx="3" />
                <rect x="124" y="98" width="27" height="17" rx="3" />
                <path d="M116 104 Q120 101 124 104 M89 103 L80 102 M151 103 L160 102" />
              </g>
              <path d="M92 101 L98 101 M127 101 L133 101" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
              {/* nariz */}
              <path d="M121 110 Q117 119 122 121" {...linha} strokeWidth="2" />
              {/* bigode fino */}
              <path d="M107 127 Q113 122 120 124.5 Q127 122 133 127 Q127 125.5 120 127 Q113 125.5 107 127 Z" fill={TINTA} stroke={TINTA} strokeWidth="1.2" strokeLinejoin="round" />
              {/* boca */}
              <path className="boca-sorriso" d="M114 131 Q122 134.5 128 128.5" {...linha} strokeWidth="2" />
              <ellipse className="boca-o" cx="120" cy="132" rx="3.2" ry="4" fill={TINTA} opacity="0" />
              {/* cavanhaque */}
              <path d="M116 137 Q120 136 124 137 Q123 144 120 145 Q117 144 116 137 Z" fill={TINTA} />
            </g>
            </g>
          </g>
          </g>

          {/* traços de susto, como nos quadrinhos */}
          <g className="susto" opacity="0">
            <path d="M176 44 L182 26 M186 50 L198 38 M188 62 L204 60" stroke={LIMA} strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}
