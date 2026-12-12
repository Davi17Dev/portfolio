// Onde cada coisa fica na tela, em frações (x da esquerda, y do topo, h = altura).
// O mesmo valor posiciona o HTML (vw/vh) e a cena 3D, para os dois baterem certinho.
export const LAYOUT = {
  deitada: {
    foto: { x: 0.74, y: 0.5, h: 0.78 },
    desenho: { x: 0.25, y: 0.5, h: 0.78 },
    quadro: { x: 0.68, y: 0.5, h: 0.66 },
    centro: { x: 0.5, y: 0.5, h: 0.78 },
    final: { x: 0.64, y: 0.52, h: 0.76 }, // o Funko logo ao lado do "Dev Full Stack"
  },
  empe: {
    foto: { x: 0.5, y: 0.42, h: 0.4 },
    desenho: { x: 0.5, y: 0.29, h: 0.42 },
    quadro: { x: 0.5, y: 0.73, h: 0.3 },
    centro: { x: 0.5, y: 0.42, h: 0.5 },
    final: { x: 0.5, y: 0.33, h: 0.42 },
  },
};

export const ehDeitada = (w, h) => w > h * 1.1;

/** Converte um lugar da tela para unidades da cena (z = 0). */
export function naCena(l, w, h) {
  return { x: (l.x - 0.5) * w, y: (0.5 - l.y) * h, altura: l.h * h };
}

/** Estilo da caixa HTML no mesmo lugar. */
export function caixa(l, aspecto) {
  return { left: `${l.x * 100}vw`, top: `${l.y * 100}vh`, height: `${l.h * 100}vh`, aspectRatio: aspecto };
}
