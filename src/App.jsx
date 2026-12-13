import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import Hero from "./secoes/Hero.jsx";
import Sobre from "./secoes/Sobre.jsx";

gsap.registerPlugin(ScrollTrigger);

// O site antigo (Lego, Funko, partículas) está em ../site-antigo e em src/cena/, que não é mais importada.
export default function App() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    const tique = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tique);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tique); lenis.destroy(); };
  }, []);

  return (
    <>
      <a className="pular mono" href="#sobre">Pular a abertura</a>
      <main>
        <Hero />
        <section id="sobre" className="sobre">
          <Sobre />
        </section>
        <section id="versoes" className="proxima">
          <p className="mono kicker">Próxima etapa</p>
          <p className="proxima-titulo">O desenvolvedor full stack trabalha em várias áreas. <em>Ou seja: várias versões dele mesmo.</em></p>
          <p className="proxima-texto">Aqui entra a galeria 3D no vácuo, com as versões feitas no Blender.</p>
        </section>
      </main>
    </>
  );
}
