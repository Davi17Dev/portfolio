import { useEffect, useRef } from "react";

// true enquanto o mouse (ou o dedo) está mexendo na página.
// Começa falso para o efeito não agir no centro da tela antes de alguém mexer.
export function useMouseAtivo() {
  const ativo = useRef(false);
  useEffect(() => {
    const on = () => (ativo.current = true);
    const off = () => (ativo.current = false);
    const soltou = (e) => { if (e.pointerType !== "mouse") off(); }; // dedo saiu da tela
    addEventListener("pointermove", on);
    addEventListener("pointerup", soltou);
    addEventListener("pointercancel", soltou);
    document.documentElement.addEventListener("pointerleave", off);
    return () => {
      removeEventListener("pointermove", on);
      removeEventListener("pointerup", soltou);
      removeEventListener("pointercancel", soltou);
      document.documentElement.removeEventListener("pointerleave", off);
    };
  }, []);
  return ativo;
}
