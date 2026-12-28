// Palácio 3D: cinco quartos temáticos e três jeitos de visitar. Rolar e clicar são o mesmo passeio; o jogo é à parte.
// Modelo: D:\modelos 3d\palacio-blocos.blend -> public/modelos/palacio.glb. A régua e os trajetos estão em rotas.js.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { PROJETOS } from "../dados/projetos.js";
import { TOTAL, lerPontos } from "./rotas.js";
import Camera, { reduz } from "./Camera.jsx";
import { Enfeites, NoComodo, Obra, Porta, Tema, Visao } from "./Quartos.jsx";
import { leve } from "./ligado.js";
import "./acabamento.js";
import { Boneco, Controles, Direcional } from "./Jogo.jsx";
import "./palacio.css";

// cada aparelho baixa só o seu caminho: luz ao vivo e efeitos no computador, luz pronta no celular
const Ambiente = lazy(() => (leve ? import("./Leve.jsx") : import("./Ambiente.jsx")));
const MODELO = leve ? "./modelos/palacio-leve.glb" : "./modelos/palacio.glb";

function Cena({ api, secao, cartao, fade, estado, onEstado, fontes, paredes, onQuadros, jogo, centro, onJogoPronto, onFoto, onEsc, onDpr }) {
  const { scene } = useGLTF(MODELO);
  const pontos = useMemo(() => lerPontos(scene), [scene]);
  const luzes = useRef(null); // o sol e a luz do quarto, que os efeitos também leem
  const { fase, i, foto } = estado, noQuarto = fase === "quarto", atual = fase === "chegada" || fase === "salao" ? -1 : i;
  return (
    <>
      <fog attach="fog" args={["#c9d3da", 70, 330]} />
      <Ambiente cena={scene} pontos={pontos} atual={atual} api={api} luzes={luzes} onDpr={onDpr} />
      <Tema cena={scene} atual={atual} />
      <primitive object={scene} />
      {PROJETOS.map((p, n) => (
        <React.Fragment key={p.nome}>
          <Porta p={p} i={n} pontos={pontos} fontes={fontes} ativa={fase === "salao"} comPlacas={atual >= 0 && Math.abs(atual - n) < 2} api={api} />
          <NoComodo n={n}><Obra p={p} i={n} pontos={pontos} quadros={paredes[n]} onQuadros={onQuadros} api={api} perto={Math.abs(n - centro) < 2}
            ativa={(noQuarto && i === n) || (fase === "jogo" && foto < 0)} foto={foto >= 0 && i === n ? foto : undefined} /></NoComodo>
        </React.Fragment>
      ))}
      <NoComodo n={4}><Enfeites pontos={pontos} perto={centro > 2} atual={atual} noJogo={fase === "jogo"} /></NoComodo>
      <Camera pontos={pontos} paredes={paredes} api={api} secao={secao} cartao={cartao} fade={fade} onEstado={onEstado} />
      <Visao cena={scene} luzes={luzes} />
      {jogo && <Suspense fallback={null}><Boneco api={api} onPronto={onJogoPronto} /></Suspense>}
      {fase === "jogo" && <Controles api={api} onFoto={onFoto} onEsc={onEsc} />}
    </>
  );
}

const Nomes = ({ classe, rotulo, atual, onIr, primeiro }) => (
  <nav className={classe} aria-label={rotulo}>
    {PROJETOS.map((x, n) => (
      <button type="button" key={x.nome} ref={n === 0 ? primeiro : undefined} aria-label={x.nome} aria-current={n === atual ? "true" : undefined} onClick={() => onIr(n)}>
        <span className="num" aria-hidden="true">{n + 1}</span><span className="nome">{x.nome}</span>
      </button>
    ))}
  </nav>
);

export default function Palacio({ onSair }) {
  const secao = useRef(null), cartao = useRef(null), fade = useRef(null), titulo = useRef(null), opcoes = useRef(null), linhaFotos = useRef(null), telaJogo = useRef(null), primeiroNome = useRef(null), api = useRef(null);
  const [estado, setEstado] = useState({ fase: "chegada", i: 0, foto: -1, perto: -1 });
  const [paredes, setParedes] = useState([]); // fotos medidas e arrumadas, por projeto
  const onQuadros = useCallback((n, quadros) => setParedes((ps) => { const x = [...ps]; x[n] = quadros; return x; }), []);
  const [dpr, setDpr] = useState([1, 1.5]); // no celular, Leve.jsx abaixa se os quadros caírem
  const [visivel, setVisivel] = useState(true);
  const [fontes, setFontes] = useState(false);
  const [jogo, setJogo] = useState(false); // o boneco está carregando ou em cena
  const [escolher, setEscolher] = useState(false);
  const usou = useRef(false); // só mexe no foco quando a pessoa escolheu algo, uma vez por escolha
  const { fase, i, foto, perto } = estado, andando = fase === "andando", noJogo = fase === "jogo";
  // enquanto anda, o que estava na tela continua lá (o foco não se perde)
  const [painel, setPainel] = useState(estado);
  useEffect(() => { if (!andando) setPainel(estado); }, [estado, andando]);
  const [centro, setCentro] = useState(0); // quarto em volta do qual as fotos ficam na memória
  useEffect(() => { if (i >= 0) setCentro(i); }, [i]);
  const comCartao = painel.fase === "quarto" || (painel.fase === "jogo" && painel.foto >= 0);
  const n = Math.max(0, painel.i), p = PROJETOS[n], fotos = paredes[n] ?? [], aberta = comCartao ? fotos[painel.foto] : undefined;

  useEffect(() => {
    document.fonts.load('112px "Instrument Serif"').finally(() => setFontes(true));
    const io = new IntersectionObserver(([en]) => setVisivel(en.isIntersecting));
    io.observe(secao.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => { // o botão usado pode ter sumido: o foco vai para o que apareceu
    if (!usou.current || painel.fase !== fase) return;
    usou.current = false;
    if (comCartao && foto >= 0) { if (document.activeElement === document.body || noJogo) linhaFotos.current?.querySelector("button")?.focus({ preventScroll: true }); }
    else if (comCartao) titulo.current?.focus({ preventScroll: true });
    else if (fase === "salao") opcoes.current?.querySelector("button")?.focus({ preventScroll: true });
    else if (noJogo) telaJogo.current?.focus({ preventScroll: true });
  }, [painel, fase]);
  useEffect(() => { if (escolher) primeiroNome.current?.focus({ preventScroll: true }); }, [escolher]);
  useEffect(() => { if (fase !== "salao") setEscolher(false); }, [fase]);

  useEffect(() => {
    if (fase !== "quarto" || foto < 0) return;
    const esc = (e) => { if (e.key === "Escape") abrir(-1); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [fase, foto, n]);

  const usar = (f) => { usou.current = true; f(api.current); };
  const ir = (x) => usar((a) => a?.ir(x));
  const abrir = (k) => usar((a) => a?.abrir(n, k));
  const vizinha = (d) => abrir((painel.foto + d + fotos.length) % fotos.length);
  const andar = () => { usou.current = true; setJogo(true); };
  const jogoPronto = useCallback(() => api.current.jogar(), []);
  const sairDoJogo = (depois) => usar((a) => a.sairDoJogo(() => { setJogo(false); depois?.(); }));

  return (
    <section id="palacio" ref={secao} style={{ "--telas": TOTAL + 1 }} aria-label="Galeria em forma de palácio">
      <div className="pal-palco">
        <Canvas flat shadows={leve ? false : "percentage"} gl={{ antialias: leve, alpha: !leve, powerPreference: "high-performance" }} dpr={dpr} frameloop={visivel ? "always" : "never"} camera={{ position: [0, 17, 92], fov: 55, near: 0.1, far: 500 }}>
          <Suspense fallback={null}>
            <Cena api={api} secao={secao} cartao={cartao} fade={fade} estado={estado} onEstado={setEstado} onDpr={setDpr} fontes={fontes} paredes={paredes} onQuadros={onQuadros}
              jogo={jogo} centro={centro} onJogoPronto={jogoPronto} onFoto={() => perto >= 0 && usar((a) => a.abrir(i, perto))} onEsc={() => (foto >= 0 ? abrir(-1) : sairDoJogo())} />
          </Suspense>
        </Canvas>
        <div className="pal-fade" ref={fade} />
        <div className="pal-ui">
          {painel.fase === "quarto" && <Nomes classe="pal-topo" rotulo="Projetos" atual={andando ? i : n} onIr={ir} />}
          <button type="button" className="pal-sair" onClick={() => (noJogo ? sairDoJogo(onSair) : onSair())}>Sair do palácio</button>
          {painel.fase === "chegada" && <button type="button" className="pal-entrar forte" onClick={() => usar((a) => a?.chegar())}>Entrar no palácio</button>}
          {painel.fase === "salao" && (
            <div className={"pal-opcoes" + (andando ? " indo" : "")} ref={opcoes} role="group" aria-label="Como você quer visitar?">
              {escolher && <Nomes classe="pal-nav" rotulo="Escolha um projeto" onIr={ir} primeiro={primeiroNome} />}
              <div className="pal-nav">
                <button type="button" className="forte" onClick={() => ir(0)}>Só rolar</button>
                <button type="button" className="forte" aria-expanded={escolher} onClick={() => setEscolher(!escolher)}>Escolher projeto</button>
                <button type="button" className="forte" aria-disabled={jogo} onClick={andar}>{jogo ? "Carregando..." : "Andar pelo palácio"}</button>
              </div>
            </div>
          )}
          {comCartao && (
            <article className={"pal-cartao" + (andando ? " indo" : "") + (painel.foto >= 0 ? " perto" : "")} ref={cartao} aria-labelledby="pal-titulo">
              <p>{p.tipo}</p>
              <h2 id="pal-titulo" ref={titulo} tabIndex={-1}>{p.nome}</h2>
              <p className="pal-texto">{p.texto}</p>
              <ul aria-label="Feito com">{p.feito.map((f) => <li key={f}>{f}</li>)}</ul>
              <div className="pal-linha">
                {p.links.map(([rotulo, href]) => <a key={href} href={href} tabIndex={andando ? -1 : undefined} target="_blank" rel="noopener" aria-label={`${rotulo}: ${p.nome} (abre em outra aba)`}>{rotulo}</a>)}
              </div>
              {fotos.length > 0 && (
                <div className="pal-fotos">
                  {aberta && <p><b>Foto {painel.foto + 1} de {fotos.length}</b> {aberta.titulo}</p>}
                  <div className="pal-linha" ref={linhaFotos} role="group" aria-label="Fotos">
                    {!aberta && <button type="button" onClick={() => abrir(0)}>{fotos.length > 1 ? "Ver as fotos de perto" : "Ver a foto de perto"}</button>}
                    {aberta && fotos.length > 1 && <button type="button" onClick={() => vizinha(-1)}>Foto anterior</button>}
                    {aberta && fotos.length > 1 && <button type="button" onClick={() => vizinha(1)}>Próxima foto</button>}
                    {aberta && <button type="button" onClick={() => abrir(-1)}>{noJogo ? "Voltar ao jogo" : "Ver a parede toda"}</button>}
                  </div>
                </div>
              )}
              {painel.fase === "quarto" && (
                <div className="pal-linha" role="group" aria-label="Passeio">
                  {n < PROJETOS.length - 1 && <button type="button" className="pal-proximo" onClick={() => ir(n + 1)}>Próximo projeto</button>}
                  <button type="button" onClick={() => usar((a) => a.salao())}>Voltar ao salão</button>
                  <button type="button" className="forte" aria-disabled={jogo} onClick={andar}>{jogo ? "Carregando..." : "Andar pelo palácio"}</button>
                </div>
              )}
            </article>
          )}
          {noJogo && foto < 0 && (
            <div className="pal-jogo" ref={telaJogo} tabIndex={-1} role="group" aria-label="Andando pelo palácio">
              <p className="pal-onde">{i < 0 ? "Salão" : PROJETOS[i].nome}</p>
              <p className="pal-ajuda"><span className="teclas">WASD ou setas para andar, arraste para olhar, Esc para voltar ao passeio</span><span className="toque">Arraste para olhar</span></p>
              <Direcional api={api} />
              <div className="pal-acoes">
                {perto >= 0 && <button type="button" className="forte" onClick={() => usar((a) => a.abrir(i, perto))}>Ver foto<span className="teclas"> (E)</span></button>}
                <button type="button" onClick={() => sairDoJogo()}>Voltar ao passeio</button>
              </div>
            </div>
          )}
          <p className="pal-voz" aria-live="polite">
            {andando ? (i < 0 ? "Voltando ao salão" : `Andando até ${PROJETOS[i].nome}`) : aberta ? `${p.nome}, foto ${painel.foto + 1} de ${fotos.length}: ${aberta.titulo}. ${aberta.alt}` : fase === "quarto" ? `Projeto ${n + 1} de ${PROJETOS.length}: ${p.nome}. Parede com ${fotos.length} ${fotos.length === 1 ? "foto" : "fotos"}.` : noJogo ? `Você está andando: ${i < 0 ? "salão" : PROJETOS[i].nome}.` : fase === "salao" ? "No salão. Escolha como visitar: rolar, escolher um projeto ou andar." : "Chegando ao palácio."}
          </p>
        </div>
      </div>
    </section>
  );
}

useGLTF.preload(MODELO);
