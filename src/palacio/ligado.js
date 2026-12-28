const pedido = import.meta.env.DEV ? new URLSearchParams(location.search) : null; // só no computador do Davi
// Liga e desliga cada efeito pelo endereço, para medir o peso de um por um: palacio.html?sem=reflexo,sombra
const sem = pedido?.get("sem")?.split(",") ?? [];
export const ligado = (nome) => !sem.includes(nome); // sombra reflexo grama particulas ao volume bloom cor msaa oculta longe
// Aparelho de toque (celular, tablet): luz pronta e um desenho por cômodo. ?leve=1 mostra no computador
export const leve = pedido?.has("leve") ? pedido.get("leve") === "1" : matchMedia("(pointer: coarse)").matches;
