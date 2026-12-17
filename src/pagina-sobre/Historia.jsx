// Minha história: a foto do topo vai apagando, o preto sobe com a borda em verde volt e o título surge devagar.
// Depois o título encolhe para o canto superior esquerdo e fica lá, enquanto a linha do tempo desce em zigue-zague:
// esquerda, direita, esquerda, direita e, por fim, o meio.
import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ScrollGradientReveal from "../components/ui/scroll-gradient-reveal.tsx";
import "./historia.css";

gsap.registerPlugin(ScrollTrigger);

// foto sem src = ainda falta (aparece uma moldura tracejada com o texto de `falta`)
const ETAPAS = [
  {
    lado: "esq",
    chamada: "Desde cedo, fissurado por computadores e tecnologia.",
    fotos: [
      { src: "./historia/01-crianca-no-pc.jpg", alt: "Davi pequeno, de óculos, jogando no notebook" },
      { src: "./historia/02-escola-recorte.jpg", alt: "Davi criança, de óculos, numa apresentação da escola ao lado de um computador" },
    ],
  },
  {
    lado: "dir",
    antes: "Até que finalmente consegui realizar o grande sonho:",
    fotos: [
      { src: "./historia/04-sesi-familia.webp", alt: "Davi com a família na frente do SESI, segurando cartazes de parabéns" },
      { src: "./historia/03-senai-espelho.jpg", alt: "Davi com a camiseta do SENAI, tirando foto no espelho" },
    ],
    depois: "estudar Análise e Desenvolvimento de Sistemas no SENAI.",
  },
  {
    lado: "esq",
    antes: "Criei diversos projetos, ganhei muito conhecimento e contei com ótimos tutores.",
    mosaico: [
      { src: "./projetos/banner-marketplace-rural.webp", alt: "Marketplace Rural, o TCC" },
      { src: "./projetos/banner-buzz-codex.webp", alt: "Buzz Codex" },
      { src: "./projetos/banner-catalogo.webp", alt: "Catálogo online" },
      { src: "./projetos/banner-rpg.webp", alt: "RPG O Pântano dos Afogados" },
    ],
  },
  { lado: "dir", antes: "Apresentei o TCC e me formei com sucesso.", fotos: [
    { src: "./historia/05-tcc-buzz-codex.webp", alt: "Davi e a equipe da Buzz Codex no estande de apresentação do TCC" },
    { src: "./historia/06-formatura.jpg", alt: "Davi na formatura, segurando o diploma com a família" },
  ] },
  {
    lado: "meio",
    antes: "Agora é o início de uma nova jornada:",
    fotos: [{ src: "./historia/07-faculdade.webp", alt: "Davi em frente à UNIFAE, em São João da Boa Vista" }],
    depois: "Engenharia de Software na UNIFAE.",
  },
];

const DE = { esq: { x: -70 }, dir: { x: 70 }, meio: { y: 70 } };

export default function Historia() {
  const raiz = useRef(null);

  useLayoutEffect(() => {
    const el = raiz.current;
    const hist = el.querySelector(".hist");
    const hero = el.previousElementSibling; // a página Elias, montada logo antes

    const ctx = gsap.context(() => {
      // a foto do topo fica onde está e só vai apagando (a variável é lida no sobre.css)
      if (hero) gsap.fromTo(hero, { "--giro-op": 1 }, { "--giro-op": 0, ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });

      // título: as letras surgem do fundo (pequenas, desfocadas) e crescem até compor o nome no meio da tela;
      // depois o título inteiro encolhe devagar até o canto. Começa só quando a camada já está presa no topo.
      const titulo = el.querySelector(".hist-titulo");
      const canto = () => Math.min(46, innerWidth * 0.08) / parseFloat(getComputedStyle(titulo).fontSize); // até 46px no canto
      gsap.set(titulo, { xPercent: -50, yPercent: -50, autoAlpha: 1 });
      gsap.timeline({ scrollTrigger: { trigger: hist, start: "top top", end: "+=250%", scrub: 0.8, invalidateOnRefresh: true } })
        .fromTo(".hist-letra", { autoAlpha: 0, scale: 0.15, filter: "blur(24px)" },
          { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.2, ease: "power3.out", stagger: { each: 0.05, from: "center" } })
        .to(titulo, { left: "5vw", top: "6vh", xPercent: 0, yPercent: 0, scale: canto, duration: 1.4, ease: "power3.inOut" }, "+=0.5")
        .fromTo(".hist-veu", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, "<0.6");

      // a linha vai sendo desenhada conforme desce
      gsap.fromTo(".hist-linha", { "--traco": 0 }, { "--traco": 1, ease: "none",
        scrollTrigger: { trigger: ".hist-linha", start: "top 60%", end: "bottom 60%", scrub: true } });

      // cada etapa entra do seu lado
      gsap.utils.toArray(".hist-etapa").forEach((etapa) => {
        gsap.fromTo(etapa.children, { autoAlpha: 0, filter: "blur(8px)", ...DE[etapa.dataset.lado] },
          { autoAlpha: 1, filter: "blur(0px)", x: 0, y: 0, stagger: 0.12, ease: "power2.out",
            scrollTrigger: { trigger: etapa, start: "top 88%", end: "top 50%", scrub: 1 } });
      });
    }, el);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  return (
    <div id="historia" ref={raiz}>
      <ScrollGradientReveal
        label="Minha história"
        beforeColor="#f5f5f2"
        gradient={["#eef6c4", "#d9fd19", "#6f8a0b", "#26300a"]}
        afterColor="#141414"
        scrollLength={2.5}
        beforeText=""
        beforeText2=""
        afterText=""
        afterText2=""
      />
      <section className="hist" aria-labelledby="hist-titulo">
        {/* camada parada na tela: o título e um véu no topo para a linha do tempo sumir antes de chegar nele */}
        <div className="hist-fixo">
          <div className="hist-veu" aria-hidden="true" />
          <h2 className="hist-titulo" id="hist-titulo" aria-label="Minha história">
            {["Minha", "história"].map((p) => (
              <span className="hist-palavra" aria-hidden="true" key={p}>
                {[...p].map((l, i) => <span className="hist-letra" key={i}>{l}</span>)}
              </span>
            ))}
          </h2>
        </div>

        <div className="hist-corpo">
          <ol className="hist-linha">
            {ETAPAS.map((e, i) => (
              <li className={"hist-etapa " + e.lado} data-lado={e.lado} key={i}>
                <span className="hist-num">{String(i + 1).padStart(2, "0")}</span>
                {e.chamada && <p className="hist-depois">{e.chamada}</p>}
                {e.antes && <p className="hist-antes">{e.antes}</p>}
                {e.fotos && (
                  <div className="hist-fotos">
                    {e.fotos.map((f, j) =>
                      f.src ? <img key={j} src={f.src} alt={f.alt} />
                            : <div key={j} className="hist-falta">{f.falta}</div>)}
                  </div>
                )}
                {e.mosaico && (
                  <div className="hist-mosaico">
                    {e.mosaico.map((f) => <img key={f.src} src={f.src} alt={f.alt} />)}
                  </div>
                )}
                {e.depois && <p className="hist-depois">{e.depois}</p>}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
