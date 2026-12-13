// A página que mora dentro da tela do notebook. O primeiro viewport precisa caber em 100vh,
// porque o Hero mostra uma cópia dela (copia=true) que tem que bater pixel a pixel com a real.
export default function Sobre({ copia = false }) {
  const H = copia ? "p" : "h2";
  return (
    <div className="sobre-viewport">
      <header className="nav nav-clara">
        <span className="logo">DA</span>
        <nav className="menu mono" aria-label={copia ? undefined : "Seções"}>
          <a href="#sobre" className="ativo">Sobre</a><span>/</span><a href="#versoes">Stack</a><span>/</span><a href="#versoes">Projetos</a><span>/</span><a href="#contato">Contato</a>
        </nav>
        <a className="btn-borda mono" href="#contato">Fale comigo ↗</a>
      </header>
      <H className="sobre-nome">Davi <em>Antônio</em></H>
      <p className="sobre-sub">Desenvolvedor full stack</p>
      <p className="sobre-tags mono">São Paulo · BR — Front · Back · Mobile · IA</p>
      <div className="sobre-foto">
        <img src="./davi.jpg" alt={copia ? "" : "Davi Antônio, de camisa branca e gravata"} draggable={false} />
      </div>
    </div>
  );
}
