// Desenha um texto num canvas e devolve os pixels acesos como pontos (x, y),
// em unidades onde a largura do texto vale ~1.
export function amostrarTexto(texto, passo = 4) {
  const altura = 260;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const fonte = `900 ${altura * 0.82}px Inter, "Arial Black", sans-serif`;
  ctx.font = fonte;
  const largura = Math.ceil(ctx.measureText(texto).width + 40);
  c.width = largura;
  c.height = altura;
  ctx.font = fonte;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, largura / 2, altura / 2 + 8);
  const { data } = ctx.getImageData(0, 0, largura, altura);
  const pts = [];
  for (let y = 0; y < altura; y += passo) {
    for (let x = 0; x < largura; x += passo) {
      if (data[(y * largura + x) * 4 + 3] > 128) pts.push([(x - largura / 2) / largura, -(y - altura / 2) / largura, largura / altura]);
    }
  }
  return pts;
}

// Reaproveita os pontos até ter exatamente n (para trocar de palavra sem criar nem apagar partículas).
export function reamostrar(pts, n) {
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const p = pts[Math.floor((i / n) * pts.length)];
    out[i] = [p[0] + (Math.random() - 0.5) * 0.004, p[1] + (Math.random() - 0.5) * 0.004];
  }
  return out;
}
