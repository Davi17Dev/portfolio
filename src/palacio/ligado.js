// Liga e desliga cada efeito pelo endereço, para medir o peso de um por um: palacio.html?sem=reflexo,sombra
const sem = (import.meta.env.DEV && new URLSearchParams(location.search).get("sem")?.split(",")) || []; // só no computador do Davi
export const ligado = (nome) => !sem.includes(nome); // sombra reflexo grama particulas ao volume bloom cor msaa
