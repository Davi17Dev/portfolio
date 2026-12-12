import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Clicar e arrastar gira o boneco 360°; soltando, ele continua um pouco no embalo.
 * Devolve uma ref com o estado do arrasto, usada por aplicarGiro a cada quadro.
 */
export function useGiro(ativo) {
  const arrasto = useRef({ ativo: false, x: 0, y: 0, giro: 0, incl: 0, vel: 0, peso: 1 });
  useEffect(() => {
    if (!ativo) return;
    const a = arrasto.current;
    const baixo = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      a.ativo = true; a.x = e.clientX; a.y = e.clientY; a.vel = 0;
      document.body.classList.add("girando");
    };
    const mexe = (e) => {
      if (!a.ativo) return;
      const dx = e.clientX - a.x, dy = e.clientY - a.y;
      a.x = e.clientX; a.y = e.clientY;
      const d = dx * 0.012;
      a.giro += d; a.vel = d;
      a.incl = THREE.MathUtils.clamp(a.incl + dy * 0.004, -0.35, 0.35);
    };
    const cima = () => { a.ativo = false; document.body.classList.remove("girando"); };
    window.addEventListener("pointerdown", baixo);
    window.addEventListener("pointermove", mexe);
    window.addEventListener("pointerup", cima);
    window.addEventListener("pointercancel", cima);
    return () => {
      cima();
      window.removeEventListener("pointerdown", baixo);
      window.removeEventListener("pointermove", mexe);
      window.removeEventListener("pointerup", cima);
      window.removeEventListener("pointercancel", cima);
    };
  }, [ativo]);
  return arrasto;
}

/** Passar o mouse vira o boneco um pouco; arrastar dá a volta completa. */
export function aplicarGiro(obj, arrasto, pointer, t, dt) {
  const a = arrasto.current;
  if (!a.ativo) {
    a.giro += a.vel; // embalo depois de soltar
    a.vel *= Math.pow(0.92, dt * 60);
    a.incl *= Math.pow(0.96, dt * 60);
  }
  a.peso += ((a.ativo ? 0 : 1) - a.peso) * Math.min(1, dt * 4);
  const alvoY = a.giro + (pointer.x * 0.9 + Math.sin(t * 0.5) * 0.12) * a.peso;
  const alvoX = a.incl - pointer.y * 0.15 * a.peso;
  obj.rotation.y += (alvoY - obj.rotation.y) * Math.min(1, dt * (a.ativo ? 14 : 4));
  obj.rotation.x += (alvoX - obj.rotation.x) * Math.min(1, dt * 6);
}
