// A página Sobre (modelo Elias) dentro do protótipo: uma cópia parada na tela do PC, para o zoom,
// e a página de verdade logo depois do zoom. Sem a abertura preta e sem o cursor próprio (o protótipo já tem o dele).
import React from "react";
import ReactDOM from "react-dom/client";
import Elias from "../components/EliasHero/EliasHero.tsx";
import { SOBRE } from "../dados/sobre.js";
import "../pagina-sobre/sobre.css";
import Historia from "../pagina-sobre/Historia.jsx";
import Stacks from "../pagina-sobre/Stacks.jsx";
import EntradaGaleria from "../pagina-sobre/EntradaGaleria.jsx";
import Projetos from "../pagina-sobre/Projetos.jsx";

export function montarSobre(tela, pagina) {
  // a cópia não se mexe (estado final, como no movimento reduzido), para casar com a página de verdade na troca
  ReactDOM.createRoot(tela).render(<Elias {...SOBRE} noSplash cursor={false} reducedMotion />);
  ReactDOM.createRoot(pagina).render(<><Elias {...SOBRE} noSplash cursor={false} /><Historia /><Stacks /><EntradaGaleria /><Projetos /></>);
}
