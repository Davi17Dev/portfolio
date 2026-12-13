// Homografia de 4 pontos → CSS matrix3d. Pontos [[x,y]×4] na ordem: sup-esq, sup-dir, inf-esq, inf-dir.
const adj = (m) => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];
const mul = (a, b) => a.map((_, k) => {
  const r = (k / 3) | 0, c = k % 3;
  return a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
});
const base = (p) => {
  const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const a = adj(m), v = [0, 3, 6].map((r) => a[r] * p[3][0] + a[r + 1] * p[3][1] + a[r + 2]);
  return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
};

// h (3×3, por linhas) que leva cada ponto de src ao ponto correspondente de dst
export function homografia(src, dst) {
  return mul(base(dst), adj(base(src))).map((x, _, t) => x / t[8]);
}

export function aplicar(h, [x, y]) {
  const w = h[6] * x + h[7] * y + h[8];
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}

export function matrix3d(src, dst) {
  const h = homografia(src, dst);
  return `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`;
}

// autoteste: os 4 cantos de origem têm que cair nos 4 de destino (meio pixel de folga)
export function autoteste() {
  const src = [[0, 0], [1440, 0], [0, 900], [1440, 900]];
  const dst = [[930, 410], [1260, 450], [915, 640], [1240, 700]];
  const h = homografia(src, dst);
  src.forEach((p, k) => {
    const [x, y] = aplicar(h, p);
    console.assert(Math.hypot(x - dst[k][0], y - dst[k][1]) < 0.5, "homografia errada no canto", k, [x, y]);
  });
  return h;
}
