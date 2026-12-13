// shortcut: quadros desenhados a partir de davi-recorte.png só para testar o mecanismo; somem quando o vídeo real chegar.
import { HERO } from "./hero.js";

const carregar = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// fundo branco da foto vira transparente (o fundo é branco puro, a camisa não)
function recortar(img) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let k = 0; k < p.length; k += 4) { const m = Math.min(p[k], p[k + 1], p[k + 2]); if (m > 246) p[k + 3] = Math.max(0, (255 - m) * 28); }
  g.putImageData(d, 0, 0); return c;
}

export async function gerarQuadros() {
  const foto = recortar(await carregar("./davi-recorte.png"));
  const { N, IW, IH, TELA } = HERO, quadros = [];
  const fr = foto.width / foto.height;
  for (let i = 0; i < N; i++) {
    const c = document.createElement("canvas"); c.width = IW; c.height = IH;
    const g = c.getContext("2d"), t = i / (N - 1);
    const fundo = g.createRadialGradient(IW * 0.45, IH * 0.3, 50, IW * 0.5, IH * 0.5, IW * 0.75);
    fundo.addColorStop(0, "#3a2a20"); fundo.addColorStop(1, "#0b0b0a");
    g.fillStyle = fundo; g.fillRect(0, 0, IW, IH);
    // rosto em close → corpo → giro para a esquerda → sentado com o notebook
    const alto = IH * (2.6 - 1.5 * suave(0, 0.5, t) - 0.15 * suave(0.75, 0.85, t));
    const cx = IW * (0.5 - 0.17 * suave(0.5, 0.75, t));
    const giro = Math.cos(Math.PI * suave(0.5, 0.75, t)); // 1 → -1: espelha no meio do giro
    const topo = IH * (0.02 - 0.35 * (1 - suave(0, 0.5, t)) + 0.08 * suave(0.75, 0.85, t));
    g.save(); g.filter = "grayscale(1) contrast(1.15) brightness(0.85)";
    g.translate(cx, 0); g.scale(Math.max(0.06, Math.abs(giro)) * Math.sign(giro || 1), 1);
    g.drawImage(foto, -alto * fr / 2, topo, alto * fr, alto); g.restore();
    // notebook no colo: entra entre 78% e 85% e fica PARADO até o fim (a tela não pode escorregar)
    const a = suave(0.78, 0.85, t);
    if (a > 0) {
      g.globalAlpha = a;
      const [se, sd, ie, id] = TELA, m = 14;
      g.fillStyle = "#1d1c1a";
      g.beginPath(); g.moveTo(se[0] - m, se[1] - m); g.lineTo(sd[0] + m, sd[1] - m); g.lineTo(id[0] + m, id[1] + m); g.lineTo(ie[0] - m, ie[1] + m); g.closePath(); g.fill();
      g.fillStyle = "#f4f1ea";
      g.beginPath(); g.moveTo(...se); g.lineTo(...sd); g.lineTo(...id); g.lineTo(...ie); g.closePath(); g.fill();
      g.fillStyle = "#2a2926";
      g.beginPath(); g.moveTo(ie[0] - 40, ie[1] + m); g.lineTo(id[0] + 60, id[1] + m); g.lineTo(id[0] + 20, id[1] + 60); g.lineTo(ie[0] - 90, ie[1] + 50); g.closePath(); g.fill();
      g.globalAlpha = 1;
    }
    g.fillStyle = "rgba(236,232,225,.35)"; g.font = "500 14px 'Geist Mono', monospace";
    g.fillText(`QUADRO PROVISÓRIO ${String(i + 1).padStart(2, "0")}/${N}`, 40, IH - 36);
    quadros.push(c);
  }
  return quadros;
}
