// Conteúdo da página Sobre (o modelo "Elias" do 21st.dev). Para trocar foto, textos ou projetos, mude só aqui.

export const SOBRE = {
  brand: { name: "Dev Full Stack", href: "#top" }, // o "DA" sozinho não dizia nada
  navLinks: {
    left: [
      { label: "Início", href: "#top", active: true },
      { label: "Sobre mim", href: "#historia" },
    ],
    right: [
      { label: "Projetos", href: "#projetos" },
      { label: "Stack", href: "#stack" },
    ],
  },
  navCta: { label: "Contato", href: "#contato" },
  navStatus: { label: "Disponível", detail: "São Paulo · BR" },

  name: { first: "Davi", last: "Antonio" },
  intro: {
    roles: ["Front", "Back", "Mobile", "IA"],
    headline: ["Dev full stack", "apaixonado por", "tecnologia."],
    description:
      "Sempre fui fissurado em computadores e games. Hoje transformo essa curiosidade em sites, apps e sistemas úteis de verdade.",
  },
  // recorte com fundo transparente; trocar por uma versão maior quando houver (mesmo nome, ajuste width/height)
  portrait: { src: "./davi-elias.png", alt: "Davi Antônio, de moletom branco e óculos espelhados", width: 509, height: 679 },

  // sem livros nem carta: embaixo da foto vem a Minha história (o componente esconde os dois quando estão vazios)
  books: [],
  bookCard: { href: "#projetos", open: "Abrir", close: "Fechar e mostrar o próximo projeto", folio: "1" },

  letter: {
    eyebrow: "Uma carta para o amanhã",
    greeting: "Querido amanhã,",
    stamp: "Escrita",
    postmark: "Davi",
    seal: "DA",
    sealing: "Selada para",
    counter: "Carta",
    messages: [],
  },
  socialLinks: [], // GitHub volta no Contato

  // textos curtos do cursor (sobre os projetos)
  motion: { cursor: { readLabel: "Abrir" } },
};
