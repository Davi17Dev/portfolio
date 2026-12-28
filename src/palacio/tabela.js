// material do modelo: [textura, metros por repetição, ajustes]. brilho = força da luz própria; reflexo = espelho no piso; sss = cor da luz que atravessa
export const T = {
  parede: ["gesso", 3, { color: "#e6d6ba" }], piso: ["marmore", 2.2, { color: "#5a5248", reflexo: 0.8, relevo: 0.25 }], pedra: ["pedra", 2.6, { color: "#e2d4b8" }], chao: ["terra", 5, { color: "#5f7038" }],
  verde: ["folhagem", 1.1, { color: "#4f7031", sss: "#7fae2c", relevo: 1.6 }], serra: ["terra", 60, { color: "#7d8c78" }],
  ferro: ["metal", 0.6, { metalness: 0.85 }], vidro_janela: [, , { brilho: 0.75, roughness: 0.1 }], cera: [, , { roughness: 0.45, sss: "#ffb45a", brilho: 0.25 }],
  branco: ["gesso", 1.2, { relevo: 0.4, roughness: 0.55 }], preto: ["couro", 0.12, { altura: 0.06, roughness: 0.34 }], metal: ["metal", 0.4, { metalness: 1, color: "#c3c7cc" }], ouro: ["metal", 1.5, { metalness: 0.85, color: "#f0c26a", roughness: 1, relevo: 0.25 }],
  madeira: ["madeira", 1.1, { color: "#a56d3e" }], madeira_escura: ["madeira", 1.1, { color: "#6d472a" }], volt: [, , { roughness: 0.3, brilho: 0.3 }], acesa: [, , { brilho: 3.2 }],
  // 1. estufa
  q1_parede: ["gesso", 2.5], q1_painel: ["gesso", 2.5], q1_moldura: ["madeira", 1.4, { relevo: 0.6 }], q1_piso: ["terra", 2, { color: "#5c6b34" }], q1_teto: [, , { vidro: 0.16, color: "#dff2f6" }], q1_fita: [, , { brilho: 1.6 }],
  terra: ["terra", 0.8, { color: "#5f4129" }], folha: ["folhagem", 0.5, { sss: "#9ed035", relevo: 0.5, roughness: 0.75 }], folha_clara: ["folhagem", 0.5, { sss: "#d3ee5a", relevo: 0.5, roughness: 0.75 }],
  petala: [, , { sss: "#ffd23a", roughness: 0.6 }], tomate: [, , { roughness: 0.22, sss: "#ff5a30" }], laranja: [, , { roughness: 0.4, sss: "#ff8a40" }], palha: ["madeira", 0.35, { relevo: 1.6 }], barro: ["gesso", 0.8, { relevo: 1.5 }],
  // 2. espaço
  q2_parede: ["metal", 3, { metalness: 0.3, relevo: 0.6 }], q2_piso: ["marmore", 2.4, { color: "#1a1f45", reflexo: 1.15, roughness: 0.8 }], q2_painel: ["tecido", 0.8, { altura: 0.6 }], q2_moldura: ["metal", 2, { metalness: 0.7 }], q2_fita: [, , { brilho: 1.8 }],
  neon: [, , { brilho: 0.95 }], ciano: [, , { brilho: 1.5 }], lilas: ["gesso", 0.6, { brilho: 0.35, relevo: 2.5 }], mesa_escura: ["metal", 1, { metalness: 0.7 }], tela: [, , { brilho: 1, roughness: 0.15 }],
  // 3. salão de beleza
  q3_parede: ["gesso", 2.5, { relevo: 0.6, color: "#eda9b8" }], q3_piso: ["marmore", 1.6, { reflexo: 0.6, relevo: 0.3, color: "#ffeceb" }], q3_painel: ["tecido", 1, { altura: 0.5 }], q3_moldura: ["gesso", 3, { relevo: 0.4 }], q3_fita: [, , { brilho: 2 }],
  batom_vermelho: [, , { roughness: 0.28, sss: "#ff2a50" }], batom_rosa: ["couro", 0.16, { altura: 0.1, roughness: 0.4 }], nude: [, , { roughness: 0.35, sss: "#ffb090" }], frasco: [, , { vidro: 0.62, roughness: 0.04 }], espelho: [, , { metalness: 1, roughness: 0.03, color: "#ffffff", espelho: true }],
  // 4. taverna
  q4_parede: ["pedra", 2.8, { color: "#9a8468" }], q4_piso: ["tabuas", 2.2, { color: "#a87647", reflexo: 0.4 }], q4_teto: ["tabuas", 2.6, { color: "#6b4a30" }], q4_painel: ["gesso", 2, { relevo: 1.6 }], q4_moldura: ["madeira", 1.5, { color: "#7a5230" }], q4_fita: [, , { brilho: 2 }],
  fogo: [, , { brilho: 4.5 }], bordo: ["tecido", 0.7, { altura: 1.4, roughness: 0.95 }], osso: ["gesso", 0.5, { sss: "#ffcf90", roughness: 0.6 }], dado: ["marmore", 0.7, { roughness: 0.9 }], dado_roxo: ["marmore", 0.7, { roughness: 0.9 }],
  // 5. portfólio
  q5_parede: ["gesso", 3, { relevo: 0.6 }], q5_piso: ["marmore", 2.6, { reflexo: 0.6, relevo: 0.3 }], q5_painel: ["tecido", 1, { altura: 0.4 }], q5_moldura: ["metal", 1.6, { relevo: 0.5 }], q5_fita: [, , { brilho: 1.4 }], tela_escura: [, , { roughness: 0.12 }],
};
