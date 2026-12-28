// Página do palácio (palacio.html), aberta pela galeria do site.
import React from "react";
import ReactDOM from "react-dom/client";
import Palacio from "./Palacio.jsx";

// quem veio da galeria volta para o mesmo ponto dela; quem abriu o link direto vai para o começo do site
const veioDoSite = document.referrer.startsWith(location.origin) && history.length > 1;
const voltar = (ev) => { if (veioDoSite) { ev?.preventDefault(); history.back(); } else if (!ev) location.href = "./"; };

ReactDOM.createRoot(document.getElementById("root")).render(
  <>
    <Palacio onSair={() => voltar()} />
    <div className="pal-fim"><p>Fim da visita.</p><a href="./" onClick={voltar}>Voltar ao site</a></div>
  </>,
);
