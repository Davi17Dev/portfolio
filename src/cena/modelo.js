import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { VERDES } from "./paleta.js";

/**
 * Carrega um boneco pintado (GLB exportado do Blender, uma malha por peça)
 * e devolve uma cópia de cada peça com material próprio: assim cada peça
 * pode brilhar em lima sozinha (ao encaixar, ao explodir).
 */
export function usePecas(arquivo, { aspereza = 0.35 } = {}) {
  const { nodes } = useGLTF(arquivo);
  return useMemo(() => {
    const pecas = {};
    Object.values(nodes).forEach((n) => {
      if (!n.isMesh) return;
      const m = n.clone();
      m.position.set(0, 0, 0);
      m.material = n.material.clone();
      m.material.emissive = new THREE.Color(VERDES.lima);
      m.material.emissiveIntensity = 0;
      m.material.roughness = aspereza;
      m.material.metalness = 0;
      pecas[n.name] = m;
    });
    return pecas;
  }, [nodes, aspereza]);
}

export const LEGO_GLB = "./modelos/lego-davi.glb";
export const FUNKO_GLB = "./modelos/funko-davi.glb";
useGLTF.preload(LEGO_GLB);
useGLTF.preload(FUNKO_GLB);
