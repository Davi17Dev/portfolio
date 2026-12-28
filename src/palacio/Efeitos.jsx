// O acabamento da imagem: sombra de contato, luz no ar (volumétrica), brilho e tratamento de cor.
// As fotos dos projetos escrevem alfa 0 e passam direto: nenhum efeito muda a cor delas.
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { TEMAS } from "./Ambiente.jsx";
import { ligado } from "./ligado.js";

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const passe = (fragmentShader, uniforms, resto) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...resto }));
const NIVEIS = 5;

// meia resolução: r = sombra de contato, g = sol no ar, b = luz do quarto no ar, a = profundidade em metros
const AR = `
  #include <packing>
  varying vec2 vUv; uniform sampler2D uProf, uSolMapa, uAltoMapa; uniform mat4 uInvP, uInvV, uSolM, uAltoM; uniform vec3 uCam, uAltoPos, uAltoDir; uniform vec2 uTela; uniform float uCone, uFoco, uAo, uVol;
  vec3 olho(vec2 uv) { vec4 p = uInvP * vec4(vec3(uv, texture2D(uProf, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  float sombra(sampler2D m, vec3 c) { return any(lessThan(c.xy, vec2(0.0))) || any(greaterThan(c.xy, vec2(1.0))) ? 1.0 : step(c.z, unpackRGBAToDepth(textureLod(m, c.xy, 0.0)) + 0.002); }
  void main() {
    vec3 p = olho(vUv); vec2 px = 1.0 / uTela;
    vec3 dx1 = olho(vUv + vec2(px.x, 0.0)) - p, dx2 = p - olho(vUv - vec2(px.x, 0.0)), dy1 = olho(vUv + vec2(0.0, px.y)) - p, dy2 = p - olho(vUv - vec2(0.0, px.y));
    vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
    float ruido = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), escuro = 0.0, longe = -p.z;
    if (uAo > 0.0 && longe < 90.0) {
      const float R = 0.55; float raio = min(R * uFoco / longe, 0.18);
      for (int i = 0; i < 14; i++) {
        float a = (float(i) + ruido) * 2.39996, r = sqrt((float(i) + 0.5) / 14.0) * raio;
        vec3 d = olho(vUv + vec2(cos(a), sin(a) * uTela.x / uTela.y) * r) - p; float l = length(d);
        escuro += max(dot(n, d / max(l, 0.001)) - 0.12, 0.0) * smoothstep(R * 2.0, R * 0.4, l);
      }
      escuro = 1.0 - pow(clamp(1.0 - escuro / 14.0 * 2.1, 0.0, 1.0), 1.6);
    }
    vec2 luz = vec2(0.0);
    if (uVol > 0.0) {
      vec3 raio = (uInvV * vec4(p, 0.0)).xyz; float fim = min(length(raio), 34.0); raio = normalize(raio);
      const int N = 20; float passo = fim / float(N);
      for (int i = 0; i < N; i++) {
        vec3 q = uCam + raio * (float(i) + ruido) * passo;
        luz.x += sombra(uSolMapa, (uSolM * vec4(q, 1.0)).xyz) * passo;
        vec3 d = q - uAltoPos; float l = length(d), c = dot(d / l, uAltoDir);
        if (c > uCone) { vec4 s = uAltoM * vec4(q, 1.0); luz.y += smoothstep(uCone, mix(uCone, 1.0, 0.7), c) * sombra(uAltoMapa, s.xyz / s.w) / (1.0 + 0.22 * l * l) * passo; }
      }
    }
    gl_FragColor = vec4(escuro, luz * 0.05, longe);
  }`;
const BORRA = `
  varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uPasso;
  void main() { vec4 c = texture2D(uTex, vUv); vec3 s = c.rgb; float w = 1.0;
    for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec4 q = texture2D(uTex, vUv + uPasso * float(i)); float k = exp(-float(i * i) * 0.09) * exp(-abs(q.a - c.a) * 6.0 / (1.0 + c.a * 0.25)); s += q.rgb * k; w += k; }
    gl_FragColor = vec4(s / w, c.a); }`;
const DESCE = `
  varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uPx; uniform float uCorte;
  vec3 l(vec2 o) { vec4 c = texture2D(uTex, vUv + o * uPx); if (uCorte > 0.0) { c.rgb = min(c.rgb, 12.0) * clamp(c.a, 0.0, 1.0); float m = max(c.r, max(c.g, c.b)); c.rgb *= smoothstep(uCorte, uCorte + 0.7, m); } return c.rgb; }
  void main() { gl_FragColor = vec4((l(vec2(0.0)) * 4.0 + l(vec2(-1, -1)) + l(vec2(1, -1)) + l(vec2(-1, 1)) + l(vec2(1, 1))) / 8.0, 1.0); }`;
const SOBE = `
  varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uPx; vec3 l(float x, float y) { return texture2D(uTex, vUv + vec2(x, y) * uPx).rgb; }
  void main() { gl_FragColor = vec4((l(-2., 0.) + l(2., 0.) + l(0., 2.) + l(0., -2.) + 2. * (l(-1., 1.) + l(1., 1.) + l(1., -1.) + l(-1., -1.))) / 12.0, 1.0); }`;
const FINAL = `
  #include <common>
  varying vec2 vUv; uniform sampler2D uCena, uAr, uBrilho; uniform vec3 uSolCor, uAltoCor, uCor; uniform vec2 uTela; uniform float uSat, uNevoa, uForcaB, uGrade, uT;
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main() {
    vec4 c = texture2D(uCena, vUv), ar = texture2D(uAr, vUv); float m = clamp(c.a, 0.0, 1.0);
    vec3 x = c.rgb * mix(vec3(1.0), vec3(0.10, 0.08, 0.09), ar.r);
    x += (uSolCor * ar.g + uAltoCor * ar.b) * uNevoa + texture2D(uBrilho, vUv).rgb * uForcaB;
    x *= uCor;
    x = aces(x * 0.82);
    if (uGrade > 0.0) {
      float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
      x = mix(vec3(l), x, uSat);
      x = mix(x, x * x * (3.0 - 2.0 * x), 0.22);                                   // contraste suave
      x += (1.0 - l) * (1.0 - l) * vec3(-0.0005, 0.0, 0.0015) + l * l * vec3(0.012, 0.004, -0.010); // sombra fria, luz quente
      vec2 q = vUv - 0.5; x *= 1.0 - 0.42 * smoothstep(0.35, 0.95, length(q) * 1.25);
    }
    x = mix(c.rgb, max(x, 0.0), m);
    x = mix(1.055 * pow(max(x, 0.0), vec3(1.0 / 2.4)) - 0.055, x * 12.92, vec3(lessThanEqual(x, vec3(0.0031308))));
    gl_FragColor = vec4(x + (rand(gl_FragCoord.xy + uT) - 0.5) / 255.0, 1.0);
  }`;

export default function Efeitos({ atual, luzes }) {
  const { gl, size, viewport } = useThree();
  const o = useMemo(() => {
    const meia = { type: THREE.HalfFloatType, depthBuffer: false }, u = (v) => ({ value: v });
    const cena = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: ligado("msaa") ? 4 : 0 });
    cena.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const nada = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); nada.needsUpdate = true;
    const r = { cena, nada, ar: [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, meia)), desce: Array.from({ length: NIVEIS }, () => new THREE.WebGLRenderTarget(4, 4, meia)) };
    r.qAr = passe(AR, { uProf: u(cena.depthTexture), uSolMapa: u(nada), uAltoMapa: u(nada), uInvP: u(new THREE.Matrix4()), uInvV: u(new THREE.Matrix4()), uSolM: u(new THREE.Matrix4()), uAltoM: u(new THREE.Matrix4()), uCam: u(new THREE.Vector3()), uAltoPos: u(new THREE.Vector3()), uAltoDir: u(new THREE.Vector3()), uTela: u(new THREE.Vector2()), uCone: u(1), uFoco: u(1), uAo: u(+ligado("ao")), uVol: u(+ligado("volume")) });
    r.qBorra = passe(BORRA, { uTex: u(null), uPasso: u(new THREE.Vector2()) });
    r.qDesce = passe(DESCE, { uTex: u(null), uPx: u(new THREE.Vector2()), uCorte: u(0) });
    r.qSobe = passe(SOBE, { uTex: u(null), uPx: u(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
    r.qFinal = passe(FINAL, { uCena: u(cena.texture), uAr: u(r.ar[0].texture), uBrilho: u(r.desce[0].texture), uSolCor: u(new THREE.Color("#ffdca8")), uAltoCor: u(new THREE.Color()), uCor: u(new THREE.Vector3(1, 1, 1)), uTela: u(new THREE.Vector2()), uSat: u(1), uNevoa: u(0.3), uForcaB: u(ligado("bloom") ? 0.15 : 0), uGrade: u(+ligado("cor")), uT: u(0) });
    return r;
  }, []);
  useEffect(() => () => { [o.cena, ...o.ar, ...o.desce].forEach((t) => t.dispose()); [o.qAr, o.qBorra, o.qDesce, o.qSobe, o.qFinal].forEach((q) => { q.material.dispose(); q.dispose(); }); }, [o]);
  useEffect(() => {
    const w = Math.round(size.width * viewport.dpr), h = Math.round(size.height * viewport.dpr);
    o.cena.setSize(w, h); o.ar.forEach((t) => t.setSize(w >> 1, h >> 1)); o.desce.forEach((t, k) => t.setSize(Math.max(1, w >> (k + 1)), Math.max(1, h >> (k + 1))));
  }, [o, size, viewport.dpr]);

  useFrame(({ scene, camera, clock }, dt) => {
    const desenha = (q, alvo) => { gl.setRenderTarget(alvo); q.render(gl); }, { sol, alto } = luzes.current ?? {}, antes = gl.autoClear;
    gl.setRenderTarget(o.cena); gl.render(scene, camera);
    gl.autoClear = false;
    const a = o.qAr.material.uniforms, f = o.qFinal.material.uniforms;
    if (a.uAo.value || a.uVol.value) {
      a.uInvP.value.copy(camera.projectionMatrixInverse); a.uInvV.value.copy(camera.matrixWorld); a.uCam.value.setFromMatrixPosition(camera.matrixWorld); a.uFoco.value = camera.projectionMatrix.elements[0] / 2;
      a.uTela.value.set(o.ar[0].width, o.ar[0].height);
      if (sol?.shadow.map && alto?.shadow.map) {
        a.uSolMapa.value = sol.shadow.map.texture; a.uSolM.value = sol.shadow.matrix; a.uAltoMapa.value = alto.shadow.map.texture; a.uAltoM.value = alto.shadow.matrix;
        a.uAltoPos.value.copy(alto.position); a.uAltoDir.value.copy(alto.target.position).sub(alto.position).normalize(); a.uCone.value = Math.cos(alto.angle);
        f.uAltoCor.value.copy(alto.color).multiplyScalar(alto.intensity / 14);
      }
      desenha(o.qAr, o.ar[0]);
      const b = o.qBorra.material.uniforms;
      b.uTex.value = o.ar[0].texture; b.uPasso.value.set(1 / o.ar[0].width, 0); desenha(o.qBorra, o.ar[1]);
      b.uTex.value = o.ar[1].texture; b.uPasso.value.set(0, 1 / o.ar[0].height); desenha(o.qBorra, o.ar[0]);
    }
    if (f.uForcaB.value) {
      const d = o.qDesce.material.uniforms, s = o.qSobe.material.uniforms;
      for (let k = 0; k < NIVEIS; k++) { const de = k ? o.desce[k - 1] : o.cena; d.uTex.value = de.texture; d.uPx.value.set(1 / de.width, 1 / de.height); d.uCorte.value = k ? 0 : 1; desenha(o.qDesce, o.desce[k]); }
      for (let k = NIVEIS - 1; k > 0; k--) { s.uTex.value = o.desce[k].texture; s.uPx.value.set(1 / o.desce[k].width, 1 / o.desce[k].height); desenha(o.qSobe, o.desce[k - 1]); }
    }
    const T = TEMAS[atual < 0 ? 5 : atual], k = 1 - Math.exp(-dt * 3), fora = camera.position.z > 22;
    f.uCor.value.lerp(T.cor, k); f.uSat.value += (T.sat - f.uSat.value) * k; f.uNevoa.value += ((fora ? 0.025 : T.nevoa) - f.uNevoa.value) * k; f.uT.value = clock.elapsedTime % 10;
    desenha(o.qFinal, null);
    gl.autoClear = antes;
  }, 1);
  return null;
}
