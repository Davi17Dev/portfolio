// O reflexo do piso e da água: um plano só para o palácio todo, no nível do piso ou, do lado de fora, no da água.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

export const espelhado = { uRef: { value: null }, uRefM: { value: new THREE.Matrix4() } }; // o mesmo reflexo serve o piso todo e a água
const inversa = new THREE.Matrix4();

// `parte`: tamanho em relação à tela; `esconde(true/false)` tira da cena o que reflete. Devolve a função que desenha o reflexo
export function useReflexo(parte, borrado, esconde) {
  const e = useMemo(() => {
    const e = new Reflector(new THREE.PlaneGeometry(1, 1), { textureWidth: 4, textureHeight: 4, multisample: 0, clipBias: 0.003 });
    e.rotation.x = -Math.PI / 2;
    const t = e.getRenderTarget().texture;
    if (borrado) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; } // piso áspero lê o reflexo borrado
    espelhado.uRef.value = t; espelhado.uRefM.value = new THREE.Matrix4();
    return e;
  }, []);
  useEffect(() => () => e.dispose(), [e]);
  return ({ gl, scene, camera, size }) => {
    const dpr = gl.getPixelRatio() * parte, w = Math.round(size.width * dpr), h = Math.round(size.height * dpr), rt = e.getRenderTarget();
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    e.position.y = camera.position.z > 22 ? -0.45 : 0; e.updateMatrixWorld();
    camera.updateMatrixWorld();
    esconde(true); e.onBeforeRender(gl, scene, camera); esconde(false);
    // a matriz do three sai do plano; aqui os materiais usam a posição no mundo
    espelhado.uRefM.value.copy(e.material.uniforms.textureMatrix.value).multiply(inversa.copy(e.matrixWorld).invert());
  };
}
