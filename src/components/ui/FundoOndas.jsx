// Fundo que ondula como água ou tecido: o mouse (ou o dedo) cria ondas que se espalham e somem.
// Parado, é só o fundo liso; onde a onda passa, aparece a cor (com crista clara e vale escuro, para dar profundidade).
// Simulação clássica de água em uma grade baixa (uma célula a cada CELULA px); o canvas pequeno é esticado e o navegador suaviza.
import { useEffect, useRef } from "react";

const CELULA = 6;      // px de tela por célula da grade
const AMORTECE = 0.975; // quanto a onda dura (mais perto de 1 = mais longa)

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export default function FundoOndas({ fundo = "#f5f5f2", cor = "#d9fd19", escura = "#6f8a0b", className }) {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current, alvo = cv.parentElement, ctx = cv.getContext("2d");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const B = rgb(fundo), C = rgb(cor), E = rgb(escura);
    let W = 0, H = 0, a, b, img, raf = 0, rodando = false, visivel = false, ultimo = null;

    const medir = () => {
      W = Math.max(8, Math.ceil(cv.clientWidth / CELULA)); H = Math.max(8, Math.ceil(cv.clientHeight / CELULA));
      cv.width = W; cv.height = H;
      a = new Float32Array(W * H); b = new Float32Array(W * H);
      img = ctx.createImageData(W, H);
      pintar();
    };

    const pingo = (x, y, forca) => {
      const cx = Math.round(x), cy = Math.round(y);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const px = cx + i, py = cy + j, d = i * i + j * j;
        if (px > 0 && py > 0 && px < W - 1 && py < H - 1 && d <= 5) a[py * W + px] += forca * (1 - d / 6);
      }
    };

    // um passo da onda; devolve quanta energia ainda há (para parar o laço quando tudo acalmar)
    const passo = () => {
      let energia = 0;
      for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
        const v = ((a[i - 1] + a[i + 1] + a[i - W] + a[i + W]) / 2 - b[i]) * AMORTECE;
        b[i] = v; energia += v < 0 ? -v : v;
      }
      const t = a; a = b; b = t;
      return energia;
    };

    const pintar = () => {
      const d = img.data;
      for (let i = 0, p = 0; i < W * H; i++, p += 4) {
        const h = a[i], incl = (a[i - 1] || 0) - (a[i + 1] || 0) + (a[i - W] || 0) - (a[i + W] || 0);
        const t = Math.min(1, Math.abs(h) / 40); // quanto de verde
        let r = B[0] + (C[0] - B[0]) * t, g = B[1] + (C[1] - B[1]) * t, bl = B[2] + (C[2] - B[2]) * t;
        const s = Math.max(-1, Math.min(1, incl / 60)) * t; // luz: um lado da onda clareia, o outro escurece
        if (s > 0) { r += (E[0] - r) * s * 0.7; g += (E[1] - g) * s * 0.7; bl += (E[2] - bl) * s * 0.7; }
        else { r += (255 - r) * -s * 0.6; g += (255 - g) * -s * 0.6; bl += (255 - bl) * -s * 0.6; }
        d[p] = r; d[p + 1] = g; d[p + 2] = bl; d[p + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    };

    const quadro = () => {
      const energia = passo();
      pintar();
      if (energia > W * H * 0.002 && visivel) raf = requestAnimationFrame(quadro);
      else { rodando = false; a.fill(0); b.fill(0); pintar(); }
    };
    const acordar = () => { if (!rodando && visivel) { rodando = true; raf = requestAnimationFrame(quadro); } };

    // o rastro do mouse vira pingos ao longo do caminho (sem buracos quando ele anda rápido)
    const mover = (ev) => {
      const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / CELULA, y = (ev.clientY - r.top) / CELULA;
      if (ultimo) {
        const dx = x - ultimo.x, dy = y - ultimo.y, dist = Math.hypot(dx, dy), n = Math.min(12, Math.ceil(dist));
        const forca = Math.min(260, 60 + dist * 40);
        for (let k = 1; k <= n; k++) pingo(ultimo.x + (dx * k) / n, ultimo.y + (dy * k) / n, forca / n);
      }
      ultimo = { x, y };
      acordar();
    };
    const sair = () => { ultimo = null; };

    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(cv);
    let primeira = true;
    const io = new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting;
      if (visivel && primeira) { primeira = false; pingo(W * 0.5, H * 0.62, 500); } // um pingo ao entrar, para mostrar que mexe
      if (visivel) acordar(); else cancelAnimationFrame(raf);
    });
    io.observe(cv);
    alvo.addEventListener("pointermove", mover);
    alvo.addEventListener("pointerleave", sair);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      alvo.removeEventListener("pointermove", mover); alvo.removeEventListener("pointerleave", sair);
    };
  }, [fundo, cor, escura]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
