// Entrada da galeria, depois das Stacks: tela cheia branca com a foto do Davi e os projetos girando em volta
// (modelo Orbit Hero do 21st.dev). No fundo, o mouse cria ondas verdes, como água ou tecido.
// Para trocar textos, imagens ou a cor, mude só aqui.
import OrbitHero from "../components/ui/OrbitHero.jsx";

const FUNDO = "#f5f5f2"; // o branco do site
const ONDAS = "#d9fd19"; // a cor das ondas no fundo
const P = "./projetos/";

// ang/arco em graus no anel, y e alt em px do palco (1440x981)
const PAINEIS = [
  { ang: -18.1, arco: 33.5, y: -34.3, alt: 84.2, tipo: "card", letra: "B", titulo: "Buzz Codex", linha: "TCC · Marketplace rural" },
  { ang: -4.9, arco: 33, y: 102, alt: 74.5, tipo: "card", letra: "F", titulo: "Fazenda IoT", linha: "TCC · IoT · 3D" },
  { ang: 47.3, arco: 38.9, y: 43.6, alt: 74.1, tipo: "card", letra: "C", titulo: "Catálogo online", linha: "Web · vitrine" },
  { ang: -41.5, arco: 29.6, y: 86.4, alt: 89.7, tipo: "tile", img: P + "banner-marketplace-rural.webp" },
  { ang: 44.3, arco: 29, y: 157.6, alt: 75.6, tipo: "tile", img: P + "banner-catalogo.webp" },
  { ang: -103.8, arco: 32, y: -30, alt: 92, tipo: "card", letra: "R", titulo: "Mesa de RPG", linha: "Tempo real" },
  { ang: 112.6, arco: 20.8, y: -22, alt: 90, tipo: "tile", img: P + "banner-rpg.webp" },
  { ang: -105.2, arco: 21, y: 90.9, alt: 73, tipo: "tile", img: P + "banner-buzz-codex.webp" },
  { ang: -127.3, arco: 16, y: 72.5, alt: 78, tipo: "tile", img: P + "fazenda-1.webp" },
  { ang: 115.5, arco: 34, y: 120, alt: 70, tipo: "card", letra: "P", titulo: "Este portfólio", linha: "Web · 3D" },
  { ang: 150, arco: 22, y: -30, alt: 92, tipo: "tile", img: P + "portfolio-3.webp" },
  { ang: 178, arco: 26, y: 70, alt: 84, tipo: "tile", img: P + "rpg-1.webp" },
  { ang: -150, arco: 22, y: -25, alt: 100, tipo: "glass" },
  { ang: -175, arco: 18, y: 150, alt: 50, tipo: "tile", img: P + "catalogo-1.webp" },
];

export default function EntradaGaleria() {
  return (
    <div id="entrada-galeria">
      <OrbitHero
        fundo={FUNDO}
        ondas={ONDAS}
        kicker="Projetos"
        titulo1="O que eu já"
        titulo2="construí."
        sub={"Sistemas, sites e jogos que saíram do papel,\ndo TCC no SENAI até este portfólio."}
        cta="Ver os projetos"
        ctaHref="#projetos"
        foto={{ src: "./davi-recorte.png", style: { left: 551, top: 360, height: 640, clipPath: "inset(0 7% 0 0)" } }}
        fotoAlt="Davi Antônio, de camisa branca, gravata e óculos"
        paineis={PAINEIS}
        cardL={{ num: "5", titulo: <>projetos<br />no ar</>, texto: <>Do TCC ao 3D,<br />cada um com código.</> }}
        cardR={{ titulo: <>Aberto a<br />novos projetos</>, texto: <>Tem uma ideia?<br />Vamos conversar.</> }}
        selo="CÓDIGO • DESIGN • 3D • PROJETOS •"
        cantoEsq={<>Feito à mão,<br />linha por linha.</>}
        cantoDir={<>Role para<br />ver tudo.</>}
      />
    </div>
  );
}
