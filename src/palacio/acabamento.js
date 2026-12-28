// O tratamento de cor (curva ACES e grade). No computador roda no fim, em Efeitos.jsx; no celular entra em cada material,
// e a cena vai direto para a tela, sem imagem no meio.
import { ShaderChunk } from "three";
import { leve } from "./ligado.js";

export const GRADE = `
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  vec3 grade(vec3 x, float sat) {
    float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
    x = mix(vec3(l), x, sat);
    x = mix(x, x * x * (3.0 - 2.0 * x), 0.22);                                   // contraste suave
    return x + (1.0 - l) * (1.0 - l) * vec3(-0.0005, 0.0, 0.0015) + l * l * vec3(0.012, 0.004, -0.010); // sombra fria, luz quente
  }`;

if (leve) { // vale para todo material do three, criado antes ou depois; alfa 0 (fotos e nomes) passa sem tratamento
  ShaderChunk.common += GRADE;
  ShaderChunk.colorspace_fragment = `
    if (gl_FragColor.a > 0.0) gl_FragColor.rgb = max(grade(aces(gl_FragColor.rgb * 0.82), 1.1), 0.0); else gl_FragColor.a = 1.0;
    gl_FragColor = linearToOutputTexel(gl_FragColor);`;
}
