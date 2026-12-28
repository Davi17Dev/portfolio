// Galeria de projetos: cada projeto ocupa a tela e o próximo sobe por cima (pilha com position: sticky).
// Os textos, imagens e links ficam em src/dados/projetos.js.
// O id é "galeria" porque "projetos" já existe no protótipo (o trecho do Funko).
import React, { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./projetos.css";
import { P, PROJETOS } from "../dados/projetos.js";

gsap.registerPlugin(ScrollTrigger);

export default function Projetos() {
  const raiz = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(raiz);
    // o mesmo limite do CSS: em tela muito baixa os projetos não empilham
    mm.add("(prefers-reduced-motion: no-preference) and (min-height: 561px)", () => {
      const itens = gsap.utils.toArray(".prj");
      itens.forEach((li, i) => {
        // as imagens sobem um pouco atrasadas enquanto a tela entra
        gsap.from(li.querySelectorAll(".prj-img"), { y: (j) => 90 + j * 90, ease: "none",
          scrollTrigger: { trigger: li, start: "top bottom", end: "top top", scrub: true } });
        // e a tela de baixo recua quando a próxima cobre
        if (itens[i + 1]) gsap.to(li.firstElementChild, { scale: 0.93, "--sombra": 0.45, ease: "none",
          scrollTrigger: { trigger: itens[i + 1], start: "top bottom", end: "top top", scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);

  // volta do palácio: se o navegador recarregou a página, ela ainda cresce por um tempo; segura no convite até assentar
  useEffect(() => {
    const limpar = (e) => { if (e.persisted) sessionStorage.removeItem("palacio"); }; // voltou da memória, já no lugar certo
    addEventListener("pageshow", limpar);
    let parar;
    if (sessionStorage.getItem("palacio")) {
      sessionStorage.removeItem("palacio");
      const alvo = raiz.current, ir = () => { if (Math.abs(alvo.getBoundingClientRect().top) > 1) alvo.scrollIntoView({ behavior: "instant" }); };
      const id = setInterval(ir, 100), fim = setTimeout(() => parar(), 4000), gestos = ["wheel", "touchstart", "pointerdown", "keydown"];
      parar = () => { clearInterval(id); clearTimeout(fim); gestos.forEach((g) => removeEventListener(g, parar)); };
      gestos.forEach((g) => addEventListener(g, parar, { passive: true }));
      ir();
    }
    return () => { parar?.(); removeEventListener("pageshow", limpar); };
  }, []);

  // com Tab, o link de um projeto coberto pelo próximo ficaria escondido: volta para a tela dele
  const aoFocar = (ev, i) => {
    if (!ev.target.matches(":focus-visible")) return;
    const ul = raiz.current.querySelector("ol");
    window.scrollTo(0, ul.getBoundingClientRect().top + scrollY + ul.children[0].offsetHeight * i);
  };

  return (
    <section id="galeria" ref={raiz} aria-label="Projetos">
      <div className="prj-palacio">
        <img src="./projetos/palacio-salao.webp" alt="" loading="lazy" />
        <div>
          <h2>Visite os projetos num palácio 3D</h2>
          <p>Um quarto para cada projeto. Role, escolha uma porta ou ande com o meu boneco de Lego.</p>
          <a href="./palacio.html" onClick={() => sessionStorage.setItem("palacio", "1")}>Entrar no palácio</a>
        </div>
      </div>
      <ol>
        {PROJETOS.map((p, i) => (
          <li className="prj" key={p.nome} onFocus={(ev) => aoFocar(ev, i)}>
            <article className={`prj-tela ${p.cor}`}>
              <div className="prj-texto">
                <p className="prj-tipo">{p.tipo}</p>
                <h3>{p.nome}</h3>
                <p className="prj-sobre">{p.texto}</p>
                <ul className="prj-feito" aria-label="Feito com">{p.feito.map((f) => <li key={f}>{f}</li>)}</ul>
                <p className="prj-links">
                  {p.links.map(([rotulo, href]) => (
                    <a key={href} href={href} target="_blank" rel="noopener" aria-label={`${rotulo}: ${p.nome} (abre em outra aba)`}>{rotulo}</a>
                  ))}
                </p>
              </div>
              <div className={`prj-fotos n${p.telas.length}${p.capa ? " com-capa" : ""}`}>
                {[p.capa, ...p.telas].filter(Boolean).map((f) => (
                  <div className={"prj-img" + (f === p.capa ? " capa" : "")} key={f.src}>
                    <img src={P + f.src} alt={f.alt} loading="lazy" />
                  </div>
                ))}
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
