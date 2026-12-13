// Tudo o que depende do vídeo do Davi mora aqui. Quando os quadros reais chegarem:
//   1. coloque-os em public/hero/desktop/q001.webp … qNNN.webp
//   2. troque PLACEHOLDER para false e ajuste N, IW, IH e TELA (medidos no último quadro).
// quadros renderizados no Blender (D:\modelos 3d\Davi-cena.blend); TELA medida no quadro 60 com world_to_camera_view
export const PLACEHOLDER = false;

export const HERO = {
  pasta: "./hero/desktop/",
  N: 60, // quantidade de quadros
  IW: 1600, // largura do quadro (px)
  IH: 900, // altura do quadro (px)
  // cantos da tela do notebook NO ÚLTIMO QUADRO, em pixels do quadro: sup-esq, sup-dir, inf-esq, inf-dir
  TELA: [[392.2, 439.4], [582.9, 441.0], [388.8, 560.5], [580.3, 562.9]],
  TELA_DESDE: 0.86, // a partir de que fração dos quadros o notebook já está parado (a página aparece na tela)
  FOCO_X: 0.5, // 0 = encosta à esquerda, 1 = à direita (quando a janela corta o quadro)
  FOCO_Y: 0.5,
};

export const arquivo = (i) => `${HERO.pasta}q${String(i + 1).padStart(3, "0")}.webp`;
