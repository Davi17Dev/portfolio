// As luzes e o clima de cada lugar. Só números e cores: o computador e o celular leem daqui.
import * as THREE from "three";

export const SOL = new THREE.Vector3(20, 42, 18); // o mesmo de texturas/ceu.hdr
export const SOL_N = SOL.clone().normalize(), COR_SOL = new THREE.Color("#ffe2b8");

// luz de cada lugar; o último é o salão e o lado de fora. alto = luz do teto com sombra; fita = as duas perto das fotos;
// pontos = lâmpadas que existem no quarto [lado, distância, altura, cor, força]; geral = luz do céu e do ambiente
export const TEMAS = [
  { alto: ["#fff0c8", 40], fita: ["#ffeebb", 7], geral: 0.35, ceu: 0.55, po: ["#fff3b0", 0.5, 0.05], nevoa: 0.07, cor: [1.03, 1.03, 0.95], sat: 1.12, pontos: [] },
  { alto: ["#8f9bff", 75], fita: ["#8a7bff", 9], geral: 0.1, ceu: 0.12, po: ["#9fdcff", 0.9, 0.03], nevoa: 0.22, cor: [0.94, 0.98, 1.1], sat: 1.15, pontos: [[0, 22.6, 1.7, "#a48cff", 6], [5.6, 22.6, 1.6, "#4fd8ff", 9]] },
  { alto: ["#fff0e6", 62], fita: ["#ffe9da", 6], geral: 0.5, ceu: 0.42, po: ["#ffe3ea", 0.35, 0.02], nevoa: 0.035, cor: [1.03, 0.98, 1], sat: 1.05, pontos: [[-6.6, 21.4, 2.3, "#ffe2c0", 10], [6.6, 21.4, 2.3, "#ffe2c0", 10]] },
  { alto: ["#ffcf9a", 48], fita: ["#ffb870", 4], geral: 0.16, ceu: 0.12, po: ["#ff8a30", 1.1, 0.32], nevoa: 0.16, cor: [1.04, 1, 0.95], sat: 1.1, pontos: [[-5.7, 26.4, 3.9, "#ff9a4a", 15], [5.7, 26.4, 3.9, "#ff9a4a", 15]], fogo: true },
  { alto: ["#ffffff", 58], fita: ["#fbffe6", 4], geral: 0.42, ceu: 0.36, po: ["#ffffff", 0.25, 0.02], nevoa: 0.025, cor: [1, 1, 1.01], sat: 1.05, pontos: [[0, 24.7, 5.9, "#ffe9a8", 9], [-5, 21.8, 1.8, "#d9fd19", 2]] },
  { alto: ["#ffd9a0", 420], fita: ["#ffd9a0", 0], geral: 0.5, ceu: 0.26, po: ["#ffe6bd", 0.6, 0.04], nevoa: 0.17, cor: [1.04, 1, 0.95], sat: 1.08, pontos: [[0, 0, 5.1, "#ffc478", 150]] },
].map((t) => ({ ...t, alto: [new THREE.Color(t.alto[0]), t.alto[1]], fita: [new THREE.Color(t.fita[0]), t.fita[1]], po: [new THREE.Color(t.po[0]), t.po[1], t.po[2]], cor: new THREE.Vector3(...t.cor), pontos: t.pontos.map(([x, r, y, c, f]) => [x, r, y, new THREE.Color(c), f]) }));

