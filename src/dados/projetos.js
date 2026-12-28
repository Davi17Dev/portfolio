// Lista dos projetos, usada pela galeria em pilha (sobre.html) e pelo palácio 3D.
// Para trocar textos, links e as imagens da pilha, mude só aqui (as fotos do palácio ficam em fotos.js). `capa` é deitada (4:3) e `telas` são em pé (3:4).
export const P = "./projetos/";
export const PROJETOS = [
  {
    nome: "Marketplace Rural", tipo: "TCC no SENAI", cor: "preto",
    texto: "Produtores rurais e compradores negociam direto, sem atravessador. Uma fazenda em 3D mostra ao vivo os sensores de um ESP32: solo, estufa e silo. Fui o Full Stack de uma equipe de 5.",
    feito: ["PHP", "MySQL", "JavaScript", "ESP32", "3D"],
    capa: { src: "banner-marketplace-rural.webp", alt: "Página inicial do Marketplace Rural" },
    telas: [{ src: "buzz-codex-2.webp", alt: "As categorias de produtos do campo" }, { src: "fazenda-1.webp", alt: "A fazenda em 3D com plantação, estufa e silo" }],
    links: [["Ver na web", "https://buzzcodex.com.br/frontend/pages/marketplace.html"]],
  },
  {
    nome: "Buzz Codex", tipo: "Agência digital", cor: "volt",
    texto: "O site da agência que nasceu com a equipe do TCC: páginas modernas e responsivas para marcas que querem crescer no digital.",
    feito: ["HTML", "CSS", "JavaScript", "PHP"],
    capa: { src: "banner-buzz-codex.webp", alt: "Página inicial da Buzz Codex" },
    telas: [],
    links: [["Ver na web", "https://buzzcodex.com.br"]],
  },
  {
    nome: "Catálogo online", tipo: "Loja pelo WhatsApp", cor: "branco",
    texto: "Um problema da minha mãe e a solução que construí para ela: a cliente monta o carrinho, manda o pedido pelo WhatsApp e ela acompanha tudo num painel.",
    feito: ["JavaScript", "HTML", "CSS", "Google Apps Script"],
    capa: { src: "banner-catalogo.webp", alt: "Página inicial do catálogo online" },
    telas: [{ src: "catalogo-1.webp", alt: "A mascote do catálogo explicando como pedir" }, { src: "catalogo-2.webp", alt: "A vitrine de maquiagem com preços" }],
    links: [["Ver na web", "https://davi17dev.github.io/catalogo/"]],
  },
  {
    nome: "Mesa de RPG", tipo: "Tempo real", cor: "preto",
    texto: "O celular dos jogadores, o painel do mestre e a TV da sala, todos sincronizados. Sem orçamento para o app que a gente queria, fizemos o nosso.",
    feito: ["Firebase", "Node.js", "JavaScript"],
    capa: { src: "banner-rpg.webp", alt: "Tela do RPG O Pântano dos Afogados" },
    telas: [{ src: "rpg-1.webp", alt: "O mapa que aparece na TV da sala" }, { src: "rpg-2.webp", alt: "A abertura, com uma vela acesa" }],
    links: [["Ver na web", "https://vigilarpg.netlify.app"]],
  },
  {
    nome: "Este portfólio", tipo: "Web e 3D", cor: "volt",
    texto: "Já fui de Lego, de desenho e de Funko Pop até chegar aqui. Modelos feitos no Blender, com o scroll contando a história.",
    feito: ["React", "Three.js", "GSAP", "Blender"],
    telas: [{ src: "portfolio-1.webp", alt: "O Davi em Lego" }, { src: "portfolio-3.webp", alt: "O Davi em desenho 2D" }, { src: "portfolio-4.webp", alt: "O Davi em Funko Pop" }],
    links: [["Ver na web", "https://portfolio-nine-teal-99nlh7904q.vercel.app"]],
  },
];
