// node src/palacio/parede.teste.mjs : cabe no vão, sem encostar, principal maior, de 1 a 6 fotos
import assert from "node:assert";
import { arrumar, VAO, FOLGA, MOLDURA } from "./parede.js";
const P = [4 / 3, 1.6, 5 / 7, 16 / 9, 9 / 16], e = 1e-6;
let piorMenor = 99;
for (let n = 1; n <= 6; n++) for (let k = 0; k < P.length ** n; k += n < 5 ? 1 : 37) {
  const props = Array.from({ length: n }, (_, i) => P[Math.floor(k / P.length ** i) % P.length]), q = arrumar(props), oque = props.map((p) => p.toFixed(2)).join();
  q.forEach((a, i) => {
    assert(Math.abs(a.w / a.h - props[i]) < e, "proporção " + oque);
    assert(Math.abs(a.x) + a.w / 2 + MOLDURA <= VAO.w / 2 + e && Math.abs(a.y - VAO.y) + a.h / 2 + MOLDURA <= VAO.h / 2 + e, "fora do vão " + oque);
    if (i) assert(a.w * a.h < q[0].w * q[0].h, "principal menor " + oque);
    piorMenor = Math.min(piorMenor, Math.sqrt(a.w * a.h));
    for (const b of q.slice(i + 1)) {
      const vao = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2) - 2 * MOLDURA;
      assert(vao >= FOLGA - e, "encostou " + oque);
    }
  });
}
console.log("ok; menor foto (raiz da área):", piorMenor.toFixed(2), "m");
