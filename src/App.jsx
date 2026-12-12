import { useEffect, useLayoutEffect, useRef, useState, Suspense } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import NomeParticulas from "./cena/NomeParticulas.jsx";
import Fundo, { TIRO } from "./cena/Fundo.jsx";
import Caricatura from "./cena/Caricatura.jsx";
import Constelacao, { T_PULO } from "./cena/Constelacao.jsx";
import Transformacao from "./cena/Transformacao.jsx";
import Linguagens from "./cena/Linguagens.jsx";
import Lego from "./cena/Lego.jsx";
import Funko from "./cena/Funko.jsx";
import Galeria from "./Galeria.jsx";
import { VERDES } from "./cena/paleta.js";
import { LAYOUT, ehDeitada, naCena, caixa } from "./cena/layout.js";
import { tocarTiro, tocarExplosao, tocarPop, somLigado, ligarSom } from "./cena/som.js";

gsap.registerPlugin(ScrollTrigger);

const PALAVRAS = ["DAVI", "ANTONIO", "SANTOS"];
const FALA_2D = "Oi! Eu sou o Davi";
// no tchau ele só acena (sem balão)
const FALAS_3D = {
  2: "Agora sou feito de peças! Clica e me arrasta para me ver em 3D.",
  4: "Eu tenho várias versões. Sou versátil, assim como um Dev Full Stack.",
};
// 0 foto · 1 Davi 2D (nasce da constelação) · 2 Lego · 3 Funko · 4 apresentação
const ETAPAS = 4;
const PAUSA = 0.5; // metade de cada etapa fica parada, para dar tempo de ver
// travas: o scroll espera cada animação terminar
const TRAVA_2D = Math.round((T_PULO + 2.4) * 1000); // a constelação, o pulo e o aceno
const TRAVA_TCHAU = 2100;
const TRAVA_FRASE = 3600; // a frase "várias versões de mim" antes do Davi 2D
const FRASE = { de: 0.56, ate: 0.88, trava: 0.6, alvo: 0.7 }; // em "bruto": onde a frase aparece e onde o scroll espera
const TRAVA_LEGO = 5100; // o 2D vira constelação, a listra atravessa e monta peça por peça
const TRAVA_TIRO = 5600; // o bloco voa e vira arminha, tiro, explosão e o Funko aparecendo
// freio: na abertura o scroll anda suave, com passo máximo, e para no meio de cada etapa
const PARADAS = [1.25, 2.25, 3.25, 4.3]; // em "bruto": o meio da pausa de cada cena (a foto já é o início)
const PASSO_MAX = 240; // px por evento da rodinha (o que segura as cenas são as PARADAS)
const ESPERA_PARADA = 700; // ms parado em cada cena antes de deixar seguir
// pular: 3 roladas fortes para baixo durante uma animação pulam para a próxima cena
const PULO_ROLADAS = 3;
const PULO_JANELA = 1600; // ms para dar as 3 roladas
const PULO_FORCA = 250; // soma de px de uma rajada (eventos em sequência rápida) para contar como rolada forte

const VERSOES = [
  { tag: "v1.0", nome: "foto", dica: "eu, de verdade" },
  { tag: "v2.0", nome: "2D", dica: "desenhado em SVG, com código" },
  { tag: "v3.0", nome: "Lego", dica: "montado peça por peça, em 3D · clique e arraste para girar" },
  { tag: "v4.0", nome: "Funko Pop 3D", dica: "colecionável de vinil · arraste para girar, a cabeça balança" },
];

const CENAS = [
  ["01", "Abertura", "Nome em partículas (vórtice 3D) + as versões do Davi", "em andamento"],
  ["02", "Versões do Davi", "Foto, 2D nascendo de uma constelação, Lego que explode e Funko Pop", "em andamento"],
  ["03", "Quem eu sou", "Nome, idade, formação e o que me move", "próxima"],
  ["04", "Stack em 3D", "Ícones das linguagens flutuando e reagindo", "a fazer"],
  ["05", "Como eu construo", "Partículas montando moldes 3D + como uso IA", "a fazer"],
  ["06", "Hall da Fama · TCC", "Bento apresenta, fazenda 3D real girando, sensores ao vivo", "a fazer"],
  ["07", "Hall da Fama · RPG", "A tela escurece: sem orçamento para o app, criamos o nosso", "a fazer"],
  ["08", "Hall da Fama · Catálogo", "Volta a clarear: o problema da minha mãe e a solução", "a fazer"],
  ["09", "Contato", "WhatsApp, e-mail, serviços e links", "a fazer"],
];

// Converte o scroll (0..1) em etapa, com uma pausa em cada etapa:
// a primeira metade de cada trecho fica parada, a segunda faz a transição.
const brutoDo = (p) => p * (ETAPAS + 0.6);
function etapaDoScroll(p) {
  const bruto = brutoDo(p);
  const k = Math.floor(bruto);
  const f = Math.min(1, Math.max(0, (bruto - k - PAUSA) / (1 - PAUSA)));
  return Math.min(ETAPAS, k + f * f * (3 - 2 * f));
}

function Palco({ estagio, bruto, tiro, lapis, quadroFim, constelacao, aoConstelar, legoAtivo, aoMontar, funkoAtivo, aoMontarFunko }) {
  const { viewport } = useThree();
  const w = viewport.width, h = viewport.height;
  const deitada = ehDeitada(w, h);
  const L = deitada ? LAYOUT.deitada : LAYOUT.empe;
  // o nome em partículas fica embaixo do card de apresentação
  const nome = deitada
    ? { x: -w * 0.27, y: -h * 0.22, largura: w * 0.34, alturaMax: h * 0.17, ponto: 0.032 }
    : { x: 0, y: -h * 0.345, largura: w * 0.78, alturaMax: h * 0.06, ponto: 0.03 };
  const foto = naCena(L.foto, w, h);
  const quadro = naCena(L.quadro, w, h);
  const centro = naCena(L.centro, w, h);
  const desenho = naCena(L.desenho, w, h);
  const final = naCena(L.final, w, h);
  return (
    <>
      <color attach="background" args={[VERDES.fundo]} />
      <Fundo estagio={estagio} areas={{ quadro, centro }} tiro={tiro} lapis={lapis} quadroFim={quadroFim} />
      <Constelacao ativo={constelacao} area={quadro} lapis={lapis} quadroFim={quadroFim} aoTerminar={aoConstelar} />
      <NomeParticulas palavras={PALAVRAS} estagio={estagio} area={nome} />
      <Transformacao estagio={estagio} areaFoto={foto} areaQuadro={quadro} foto="./davi-recorte.png" />
      <Linguagens area={foto} bruto={bruto} deitada={deitada} />
      {/* luz de estúdio para o plástico brilhar */}
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 5, 6]} intensity={2.2} />
      <directionalLight position={[-4, 2, 3]} intensity={0.6} color={VERDES.claro} />
      <pointLight position={[centro.x - 2, centro.y - 1, 2]} intensity={6} color={VERDES.lima} />
      {/* os bonecos pintados vêm de arquivos .glb: o resto da cena não espera eles carregarem */}
      <Suspense fallback={null}>
        <Lego ativo={legoAtivo} area={centro} areaDesenho={desenho} aoMontar={aoMontar} tiro={tiro} />
        <Funko ativo={funkoAtivo} area={centro} areaFinal={final} estagio={estagio} tiro={tiro} aoMontar={aoMontarFunko} />
      </Suspense>
    </>
  );
}

export default function App() {
  const [etapa, setEtapa] = useState(0);
  const [desenhoPronto, setDesenhoPronto] = useState(false);
  const [tchau, setTchau] = useState(false);
  const [constelacao, setConstelacao] = useState(false);
  const [frase, setFrase] = useState(false);
  const lapis = useRef(null); // onde a ponta do lápis de estrelas está (a constelação manda)
  const quadroFim = useRef(0); // hora em que o Davi pulou e o quadro começou a se desfazer
  const [legoPronto, setLegoPronto] = useState(false);
  const [legoMontado, setLegoMontado] = useState(false);
  const [funkoPronto, setFunkoPronto] = useState(false);
  const [funkoMontado, setFunkoMontado] = useState(false);
  const [deitada, setDeitada] = useState(() => ehDeitada(innerWidth, innerHeight));
  const [som, setSom] = useState(somLigado());
  const [cenaVisivel, setCenaVisivel] = useState(true); // a cena 3D para quando sai da tela
  const foto = useRef();
  const estagio = useRef(0);
  const tiro = useRef(0); // hora do tiro no Lego (segundos), 0 = sem tiro
  const raiz = useRef();
  const retrato = useRef();

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setCenaVisivel(e.isIntersecting));
    io.observe(document.getElementById("abertura"));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const r = () => setDeitada(ehDeitada(innerWidth, innerHeight));
    addEventListener("resize", r);
    return () => removeEventListener("resize", r);
  }, []);

  // Trava: o scroll fica parado até a animação do boneco terminar.
  const travado = useRef(false);
  const tchauFeito = useRef(false);
  const desenhoVivo = useRef(false); // o Davi 2D já pulou da constelação
  const brutoAnt = useRef(0);
  const travarScroll = (s, ms, brutoAlvo) => {
    travado.current = true;
    lenis.current?.reset(); // o Lenis para onde está: quem manda agora é a trava
    // volta para a pausa da etapa (se a pessoa passou do ponto)
    const alvo = s.start + (brutoAlvo / (ETAPAS + 0.6)) * (s.end - s.start);
    scrollTo({ top: alvo, behavior: "instant" });
    let rajadas = [], ultimo = 0, soma = 0, contou = false, timer;
    const soltar = () => {
      clearTimeout(timer);
      removeEventListener("wheel", bloquear);
      removeEventListener("touchmove", bloquear);
      removeEventListener("keydown", teclas);
      travado.current = false;
    };
    const bloquear = (ev) => {
      ev.preventDefault();
      // rolou forte 3 vezes seguidas para baixo? pula a animação e vai para a próxima cena
      if (ev.type !== "wheel" || ev.deltaY <= 0) return;
      const agora = performance.now();
      const d = ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? innerHeight : 1);
      if (agora - ultimo > 180) { soma = 0; contou = false; } // começou outra rajada
      ultimo = agora;
      soma += d;
      // rolar devagar (um "tic" de cada vez) não conta; só rajadas fortes
      if (!contou && soma >= PULO_FORCA) {
        contou = true;
        rajadas = [...rajadas.filter((t) => agora - t < PULO_JANELA), agora];
      }
      if (rajadas.length >= PULO_ROLADAS) {
        soltar();
        tchauFeito.current = true; // quem está pulando não precisa do tchau no caminho
        const prox = PARADAS.find((q) => q > brutoAlvo + 0.1);
        if (prox !== undefined) dispatchEvent(new CustomEvent("davi:pular", { detail: prox }));
      }
    };
    const teclas = (ev) => {
      if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(ev.key)) ev.preventDefault();
    };
    addEventListener("wheel", bloquear, { passive: false });
    addEventListener("touchmove", bloquear, { passive: false });
    addEventListener("keydown", teclas);
    timer = setTimeout(soltar, ms);
  };

  // Freio do scroll na abertura: rolar rápido não pula cenas.
  // A rodinha, o dedo e as teclas mudam um "alvo"; a página desliza até ele (suave) e o alvo
  // para em cada cena (PARADAS) por um instante, para dar tempo de ver.
  const gatilho = useRef(null);
  const lenis = useRef(null);
  useEffect(() => {
    let alvo = scrollY, raf, esperaAte = 0, dedo = null, esperado = scrollY, sentido = 1, ocioso;
    let manda = false; // o freio só mexe na página quando foi ele quem começou o movimento
    const faixa = () => { const t = gatilho.current; return t ? [t.start, t.end] : null; };
    const brutoDe = (y, [a, b]) => ((y - a) / (b - a)) * (ETAPAS + 0.6);
    const yDe = (br, [a, b]) => a + (br / (ETAPAS + 0.6)) * (b - a);
    const dentro = (y, f) => f && y >= f[0] - 2 && y < f[1] - 2;
    const mover = (d) => {
      const f = faixa();
      const agora = performance.now();
      if (agora < esperaAte) return true; // parado numa cena: segura
      const de = alvo;
      let para = de + Math.max(-PASSO_MAX, Math.min(PASSO_MAX, d));
      const b0 = brutoDe(de, f), b1 = brutoDe(para, f);
      // cruzou o meio de uma cena? para ali
      const p = d > 0 ? PARADAS.find((q) => b0 < q - 0.002 && b1 >= q) : [...PARADAS].reverse().find((q) => b0 > q + 0.002 && b1 <= q);
      if (p !== undefined) { para = yDe(p, f); esperaAte = agora + ESPERA_PARADA; }
      alvo = Math.max(0, Math.min(para, f[1] + 40));
      manda = true;
      // parou de rolar no meio de uma transição (só céu na tela)? desliza até a próxima cena
      sentido = d > 0 ? 1 : -1;
      clearTimeout(ocioso);
      ocioso = setTimeout(encaixa, 280);
      return true;
    };
    const encaixa = () => {
      const f = faixa();
      if (!f || travado.current || !dentro(alvo, f)) return;
      const b = brutoDe(alvo, f), k = Math.floor(b), frac = b - k;
      if (frac <= PAUSA || k >= ETAPAS) return; // já está numa cena
      alvo = sentido > 0 ? yDe(k + 1.25, f) : yDe(k === 0 ? 0 : k + 0.25, f);
    };
    const ativo = (d) => {
      const f = faixa();
      if (!f || travado.current) return false;
      // dentro da abertura (ou chegando nela de baixo para cima)
      return dentro(scrollY, f) || (d < 0 && scrollY >= f[1] - 2 && scrollY < f[1] + 40);
    };
    const roda = (ev) => {
      const d = ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? innerHeight : 1);
      if (!ativo(d)) { alvo = scrollY; manda = false; return; }
      ev.preventDefault();
      mover(d);
    };
    const toca = (ev) => { dedo = ev.touches[0].clientY; };
    const arrasta = (ev) => {
      // arrastando um ícone de linguagem com o dedo: gira o ícone, a página fica parada
      if (document.body.classList.contains("girando-icone")) { ev.preventDefault(); dedo = ev.touches[0].clientY; return; }
      if (dedo == null) return;
      const y = ev.touches[0].clientY, d = (dedo - y) * 1.2;
      dedo = y;
      if (!ativo(d)) { alvo = scrollY; manda = false; return; }
      ev.preventDefault();
      mover(d);
    };
    const tecla = (ev) => {
      const k = { ArrowDown: 1, PageDown: 1, " ": 1, ArrowUp: -1, PageUp: -1 }[ev.key];
      if (!k || ev.target.closest?.("input,textarea,button,[role=radio]") || !ativo(k)) return;
      const f = faixa(), b = brutoDe(scrollY, f);
      const q = k > 0 ? PARADAS.find((v) => v > b + 0.01) : [...PARADAS].reverse().find((v) => v < b - 0.01);
      if (q === undefined) return;
      ev.preventDefault();
      alvo = yDe(q, f);
      manda = true;
    };
    const passo = () => {
      const f = faixa();
      // durante as travas quem manda é a animação; fora da abertura, o Lenis
      if (travado.current || !f || !manda) alvo = esperado = scrollY;
      else if (Math.abs(alvo - scrollY) > 0.5) {
        esperado = Math.abs(alvo - scrollY) < 2 ? alvo : scrollY + (alvo - scrollY) * 0.14;
        scrollTo({ top: esperado, behavior: "instant" });
      }
      raf = requestAnimationFrame(passo);
    };
    // rolou por outro caminho (barra de rolagem, link, trava)? o alvo passa a ser onde a página está
    const sincroniza = () => { if (Math.abs(scrollY - esperado) > 3) { alvo = scrollY; esperado = scrollY; } };
    const pular = (ev) => { const f = faixa(); if (f) { alvo = yDe(ev.detail, f); manda = true; esperaAte = performance.now() + ESPERA_PARADA; } };
    addEventListener("davi:pular", pular);
    addEventListener("wheel", roda, { passive: false });
    addEventListener("touchstart", toca, { passive: true });
    addEventListener("touchmove", arrasta, { passive: false });
    addEventListener("touchend", () => (dedo = null));
    addEventListener("keydown", tecla);
    addEventListener("scroll", sincroniza, { passive: true });
    passo();

    // Lenis: rolagem suave no resto da página (galeria e o que vier depois).
    // Na abertura e durante as travas ele não mexe em nada: lá quem manda é o freio.
    const l = new Lenis({
      autoRaf: false,
      lerp: 0.1,
      virtualScroll: ({ deltaY }) => {
        if (!faixa()) return true;
        if (travado.current || ativo(deltaY)) {
          if (l.isScrolling === "smooth") l.reset(); // entrou na abertura deslizando: para aqui
          return false;
        }
        manda = false;
        return true;
      },
    });
    lenis.current = l;
    l.on("scroll", ScrollTrigger.update);
    const tique = (t) => l.raf(t * 1000);
    gsap.ticker.add(tique);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tique);
      l.destroy();
      lenis.current = null;
      cancelAnimationFrame(raf);
      clearTimeout(ocioso);
      removeEventListener("davi:pular", pular);
      removeEventListener("wheel", roda);
      removeEventListener("touchstart", toca);
      removeEventListener("touchmove", arrasta);
      removeEventListener("keydown", tecla);
      removeEventListener("scroll", sincroniza);
    };
  }, []);

  // o tiro: a galáxia vira uma arminha, atira, o Lego explode e o Funko aparece
  const atirar = (s) => {
    tiro.current = performance.now() / 1000;
    travarScroll(s, TRAVA_TIRO, 3.2);
    setTimeout(tocarTiro, TIRO.disparo * 1000);
    setTimeout(tocarExplosao, TIRO.impacto * 1000);
    setTimeout(tocarPop, (TIRO.impacto + 0.55 + 1.25) * 1000);
  };

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gatilho.current = ScrollTrigger.create({
        trigger: "#abertura",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (s) => {
          const e = etapaDoScroll(s.progress);
          const bruto = brutoDo(s.progress);
          const desce = s.direction === 1;
          estagio.current = e;
          setEtapa(Math.round(e));
          // a foto some enquanto as partículas a desmancham
          if (foto.current) foto.current.style.opacity = String(Math.max(0, 1 - e * 12)) /* a foto some na hora: quem fica são as estrelas da explosão */;

          // as travas disparam quando o scroll CRUZA o ponto (mesmo rolando rápido, não pula nada)
          const antes = brutoAnt.current;
          brutoAnt.current = bruto;
          const cruzou = (lim) => desce && antes < lim && bruto >= lim && !travado.current;

          // a frase das versões: aparece no caminho da foto para o 2D, com o scroll esperando para dar tempo de ler
          setFrase(bruto >= FRASE.de && bruto < FRASE.ate);
          if (cruzou(FRASE.trava)) travarScroll(s, TRAVA_FRASE, FRASE.alvo);

          // quadro de estrelas: o lápis desenha a constelação e o Davi 2D pula dela
          const visivel = e > 0.93 && e < 1.03;
          if (cruzou(0.9)) travarScroll(s, TRAVA_2D, 1.2);
          // antes de virar Lego, ele se despede (mesmo rolando rápido, cruzando o ponto)
          const despede = desce && antes < 1.5 && bruto > 1.3 && desenhoVivo.current && !tchauFeito.current && !travado.current;
          if (despede) {
            tchauFeito.current = true;
            setTchau(true);
            travarScroll(s, TRAVA_TCHAU, 1.35); // volta para onde ele ainda está na tela
          } else {
            setConstelacao(visivel);
            if (!visivel) { setDesenhoPronto(false); desenhoVivo.current = false; }
            if (bruto < 1.25 || !visivel) setTchau(false);
          }
          if (bruto < 1.25) tchauFeito.current = false;

          // Lego (no centro)
          if (!desce && bruto < 2.9 && tiro.current) tiro.current = 0; // voltou: o Lego monta de novo
          if (cruzou(1.9)) travarScroll(s, TRAVA_LEGO, 2.2);
          // descendo depois do Lego: tiro!
          if (desce && bruto > 2.55 && antes < 3 && !tiro.current && !travado.current) atirar(s);
          else if (cruzou(2.9) && !tiro.current) travarScroll(s, TRAVA_TIRO, 3.2);
          const lego = e > 1.9 && e < 2.9 && !tiro.current;
          setLegoPronto(lego);
          if (!lego) setLegoMontado(false);

          // Funko
          const funko = e > 2.9 || (!!tiro.current && e > 2);
          setFunkoPronto(funko);
          if (!funko) setFunkoMontado(false);

          if (!travado.current && Math.abs(s.getVelocity()) > 1400) dispatchEvent(new Event("davi:susto"));
        },
      });
    }, raiz);
    return () => ctx.revert();
  }, []);

  // a foto inclina de leve na direção do mouse
  useEffect(() => {
    let alvoX = 0, alvoY = 0, x = 0, y = 0, raf;
    const mover = (e) => {
      alvoX = (e.clientX / innerWidth - 0.5) * 2;
      alvoY = (e.clientY / innerHeight - 0.5) * 2;
    };
    const loop = () => {
      x += (alvoX - x) * 0.06;
      y += (alvoY - y) * 0.06;
      if (retrato.current) retrato.current.style.transform = `rotateY(${x * 5}deg) rotateX(${-y * 3}deg)`;
      raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", mover);
    loop();
    return () => { removeEventListener("pointermove", mover); cancelAnimationFrame(raf); };
  }, []);

  const L = deitada ? LAYOUT.deitada : LAYOUT.empe;
  const final = etapa >= ETAPAS;
  // a etiqueta segue o boneco que está na tela
  const versao = funkoPronto ? 3 : legoPronto ? 2 : Math.min(1, etapa);
  const v = VERSOES[versao];
  const balao3d = !!FALAS_3D[etapa] && ((etapa === 2 && legoMontado) || (etapa >= 3 && funkoMontado));

  return (
    <div ref={raiz}>
      <section id="abertura">
        <div className="palco">
          <div className="canvas">
            <Canvas camera={{ position: [0, 0, 7], fov: 50 }} dpr={[1, 2]} frameloop={cenaVisivel ? "always" : "never"}>
              <Palco
                bruto={brutoAnt}
                estagio={estagio} tiro={tiro} lapis={lapis} quadroFim={quadroFim}
                constelacao={constelacao} aoConstelar={() => { desenhoVivo.current = true; setDesenhoPronto(true); }}
                legoAtivo={legoPronto} aoMontar={() => setLegoMontado(true)}
                funkoAtivo={funkoPronto} aoMontarFunko={() => setFunkoMontado(true)}
              />
            </Canvas>
          </div>

          {/* a foto recortada (direita); as partículas a desmancham e voam para o quadro de estrelas */}
          <div className="caixa caixa-foto" style={caixa(L.foto, "382 / 679")}>
            <div className="retrato-tilt" ref={retrato}>
              <img className="foto-recorte" ref={foto} src="./davi-recorte.png" alt="Foto do Davi" draggable={false} />
            </div>
          </div>
          {/* o Davi 2D pula de dentro da constelação para o lado esquerdo */}
          <div className="caixa caixa-desenho" style={caixa(L.desenho, "240 / 427")}>
            <div
              className={`pulo ${desenhoPronto ? "pula" : ""}`}
              style={{ "--dx": `${(L.quadro.x - L.desenho.x) * 100}vw`, "--dy": `${(L.quadro.y - L.desenho.y) * 100}vh` }}
            >
              <Caricatura ativo={desenhoPronto} tchau={tchau} fala={desenhoPronto && !tchau ? FALA_2D : null} />
            </div>
          </div>
          {/* balão do Lego e do Funko (no centro; no fim, do lado do texto) */}
          <div className="caixa caixa-3d" style={caixa(final ? L.final : L.centro, "382 / 679")}>
            <div className={`balao balao-lego ${final ? "balao-direita" : ""} ${balao3d ? "mostra" : ""}`} key={etapa}>{FALAS_3D[etapa]}</div>
          </div>

          {/* abertura: o card de apresentação (o nome em partículas fica logo abaixo dele) */}
          <div className={`intro ${etapa > 0 || frase ? "some" : ""}`}>
            <p className="mono eyebrow">// portfólio</p>
            <p className="intro-nome">Davi Antonio Santos</p>
            <p className="intro-linha">Dev Full Stack · Web, IoT e 3D</p>
            <p className="intro-texto">Do banco de dados à interface: sites, sistemas, IoT e 3D.</p>
            <p className="intro-dica mono">Arraste as linguagens em volta da foto</p>
          </div>

          {/* entre a foto e o 2D: o porquê das versões */}
          <div className={`frase ${frase ? "mostra" : ""}`} aria-hidden={!frase}>
            <p className="mono eyebrow">// davi · desenvolvedor full stack</p>
            <h2>
              {"Várias áreas. Várias versões de mim.".split(" ").map((p, i) => (
                <span key={i} className="palavra"><span style={{ transitionDelay: `${0.15 + i * 0.07}s` }}>{p}</span></span>
              ))}
            </h2>
            <p className="frase-texto">Web, sistemas, IoT ou 3D: eu me adapto para encaixar onde o projeto precisar.</p>
            <p className="frase-dica mono">Role para conhecer as versões ↓</p>
          </div>

          <aside className={`versoes ${final ? "some" : ""}`} aria-label="Versões do Davi">
            <p className="rotulo">Versões do Davi</p>
            <ol>
              {VERSOES.map((x, i) => (
                <li key={x.tag} className={i === versao ? "atual" : i < versao ? "feita" : ""}>
                  <span className="mono">{x.tag}</span> {x.nome}
                </li>
              ))}
            </ol>
          </aside>

          <div className={`etiqueta mono ${final ? "some" : ""}`} key={versao}>
            <strong>{v.tag}</strong> · {v.nome}
            <small>{v.dica}</small>
          </div>

          <div className={`apresentacao ${final ? "mostra" : ""}`}>
            <p className="mono eyebrow">// davi antonio santos</p>
            <h1>
              {"Dev Full Stack".split("").map((c, i) => (
                <span key={i} style={{ transitionDelay: `${i * 35}ms` }}>{c === " " ? " " : c}</span>
              ))}
            </h1>
            <p className="lema">Web, IoT e 3D. Não sou um dev qualquer: eu construo com IA <em>e entendo cada linha.</em></p>
          </div>

          <button className="som mono" onClick={() => { ligarSom(!som); setSom(!som); }} aria-pressed={som}>
            {som ? "🔊 som ligado" : "🔈 som desligado"}
          </button>

          <p className={`dica-scroll ${etapa > 0 || frase ? "some" : ""}`}>Passe o mouse no nome e role devagar ↓</p>
        </div>
      </section>

      <Galeria />

      <section className="roteiro">
        <div className="wrap">
        <p className="eyebrow">Roteiro do portfólio</p>
        <h2>As próximas cenas</h2>
        <ol>
          {CENAS.map(([n, t, d, s]) => (
            <li key={n} className={`cena-${s.replace(/\s/g, "-").normalize("NFD").replace(/[̀-ͯ]/g, "")}`}>
              <span className="mono num">{n}</span>
              <div><h3>{t}</h3><p>{d}</p></div>
              <span className="status mono">{s}</span>
            </li>
          ))}
        </ol>
        </div>
      </section>
    </div>
  );
}
