// Composição da parede: a foto principal no meio e as outras em colunas dos lados. Tudo sai das proporções reais.
export const VAO = { w: 11, h: 5, y: 3.1 }; // espaço livre na parede (y = altura do centro)
export const FOLGA = 0.25, MOLDURA = 0.09; // entre molduras; largura da moldura
const V = FOLGA + 2 * MOLDURA, W = VAO.w - 2 * MOLDURA, H = VAO.h - 2 * MOLDURA;

// todas as formas de quebrar a lista em linhas, sem mudar a ordem
const quebras = (l) => (l.length < 2 ? [l.length ? [l] : []] : quebras(l.slice(1)).flatMap((q) => [[[l[0]], ...q], [[l[0], ...q[0]], ...q.slice(1)]]));

// coluna de linhas justificadas: a largura é k * altura + c
function coluna(linhas, props) {
  if (!linhas.length) return { linhas: [], k: 0, c: 0 };
  const ls = linhas.map((ids) => ({ ids, soma: ids.reduce((s, i) => s + props[i], 0), vaos: (ids.length - 1) * V }));
  const k = 1 / ls.reduce((s, l) => s + 1 / l.soma, 0);
  return { linhas: ls, k, c: k * (ls.reduce((s, l) => s + l.vaos / l.soma, 0) - (ls.length - 1) * V) };
}

// recebe as proporções (largura / altura), a principal primeiro; devolve { x, y, w, h } de cada foto,
// com x medido ao longo da parede a partir do meio do vão
export function arrumar(props) {
  const n = props.length - 1;
  let melhor = null;
  for (let m = 0; m < 2 ** n; m++) {
    const lados = [[], []];
    for (let i = 1; i <= n; i++) lados[(m >> (i - 1)) & 1].push(i);
    if (Math.abs(lados[0].length - lados[1].length) > 1) continue;
    for (const e of quebras(lados[0])) for (const d of quebras(lados[1])) {
      const cols = [coluna(e, props), coluna(d, props)], cheias = cols.filter((c) => c.k);
      for (let hm = 1; hm <= H; hm += 0.1) {
        const wm = hm * props[0];
        if (wm > 6.5) break;
        const sobra = W - wm - cheias.length * V - cols[0].c - cols[1].c;
        const cabe = Math.min(H, n ? sobra / (cols[0].k + cols[1].k) : H);
        for (let f = 1; f > 0.35; f -= 0.1) { // laterais mais baixas, quando a altura toda as deixaria maiores que a principal
          const hs = cabe * f, larg = cols.map((c) => c.k * hs + c.c);
          let nota = 2 * Math.log(hm * wm) - 0.35 * Math.abs(larg[0] - larg[1]);
          for (let l = 0; l < 2; l++) for (const x of cols[l].linhas) {
            const h = (larg[l] - x.vaos) / x.soma;
            for (const i of x.ids) nota += h > 0.5 && h * h * props[i] * 1.3 < hm * wm ? Math.log(h * h * props[i]) : -Infinity;
          }
          if (nota > (melhor ? melhor.nota : -Infinity)) melhor = { nota, cols, larg, hs, hm, wm };
        }
      }
    }
  }
  const { cols, larg, hs, hm, wm } = melhor, q = [];
  const total = wm + cols.reduce((s, c, l) => s + (c.k ? larg[l] + V : 0), 0);
  const xm = -total / 2 + (cols[0].k ? larg[0] + V : 0) + wm / 2;
  q[0] = { x: xm, y: VAO.y, w: wm, h: hm };
  cols.forEach((c, l) => {
    const esq = l ? xm + wm / 2 + V : -total / 2;
    let topo = VAO.y + hs / 2;
    for (const x of c.linhas) {
      const h = (larg[l] - x.vaos) / x.soma;
      let px = esq;
      for (const i of x.ids) { const w = h * props[i]; q[i] = { x: px + w / 2, y: topo - h / 2, w, h }; px += w + V; }
      topo -= h + V;
    }
  });
  return q;
}
