import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { VERDES } from "./paleta.js";

const N_FOTO = 4200; // partículas que saem da foto
const N_ORBES = 1400; // orbes que vêm da galáxia ajudar a desenhar
const N = N_FOTO + N_ORBES;
const ASPECTO = 382 / 679;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);

function carregar(url) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = erro;
    img.src = url;
  });
}

// Lê uma imagem e devolve os pixels que passam no filtro, como [u, v, r, g, b] (u, v de 0 a 1).
async function amostrar(url, largura, filtro) {
  const img = await carregar(url);
  const altura = Math.round(largura / ASPECTO);
  const c = document.createElement("canvas");
  c.width = largura;
  c.height = altura;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, largura, altura);
  const { data } = ctx.getImageData(0, 0, largura, altura);
  const pts = [];
  for (let y = 0; y < altura; y++)
    for (let x = 0; x < largura; x++) {
      const i = (y * largura + x) * 4;
      if (filtro(data[i], data[i + 1], data[i + 2], data[i + 3])) pts.push([x / largura, y / altura, data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
    }
  // embaralha para pegar uma amostra espalhada por toda a imagem
  for (let i = pts.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
}

/**
 * A foto se desfaz em partículas que voam para dentro do quadro de estrelas
 * (onde o lápis vai desenhar a constelação do Davi 2D) e viram poeira lá dentro.
 * estagio: ref com a etapa do scroll (0 = foto, 1 = desenho).
 * area: { x, y, altura } do retrato em unidades da cena.
 */
export default function Transformacao({ estagio, areaFoto, areaQuadro, foto }) {
  const area = areaQuadro;
  const pontos = useRef();
  const [alvos, setAlvos] = useState(null);
  const { viewport } = useThree();

  useEffect(() => {
    let vivo = true;
    amostrar(foto, 150, (r, g, b, a) => a > 200).then((f) => vivo && setAlvos({ f }));
    return () => (vivo = false);
  }, [foto]);

  const dados = useMemo(() => {
    if (!alvos) return null;
    const altura = area.altura;
    const largura = altura * 0.8; // o quadro
    // a foto fica de um lado e o desenho do outro: as partículas atravessam a tela
    const local = (u, v) => [area.x + (u - 0.5) * largura, area.y + (0.5 - v) * altura];
    const naFoto = (u, v) => [areaFoto.x + (u - 0.5) * areaFoto.altura * ASPECTO, areaFoto.y + (0.5 - v) * areaFoto.altura];
    const inicio = new Float32Array(N * 3);
    const fim = new Float32Array(N * 3);
    const corInicio = new Float32Array(N * 3);
    const atraso = new Float32Array(N);
    const explosao = new Float32Array(N * 3); // para onde cada estrela voa na explosão (uma galáxia espalhada pela tela)
    const cx = areaFoto.x, cy = areaFoto.y + areaFoto.altura * 0.12; // o centro da explosão: o peito/rosto
    const alcance = Math.hypot(viewport.width, viewport.height) * 0.5;
    const giro = new Float32Array(N);
    const tinta = new THREE.Color(VERDES.brilho);
    const lima = new THREE.Color(VERDES.lima);
    const orbe = new THREE.Color(VERDES.folha);
    for (let i = 0; i < N; i++) {
      // um ponto na borda do quadro: as partículas da foto ajudam a formar a moldura
      let sb = Math.random() * 3.6, u, v;
      if (sb < 0.8) { u = sb / 0.8; v = 0; } else if ((sb -= 0.8) < 1) { u = 1; v = sb; } else if ((sb -= 1) < 0.8) { u = 1 - sb / 0.8; v = 1; } else { u = 0; v = sb - 0.8; }
      const [fx, fy] = local(u, v);
      fim.set([fx, fy, 0], i * 3);
      if (i < N_FOTO) {
        const p = alvos.f[i % alvos.f.length];
        const [x, y] = naFoto(p[0], p[1]);
        inicio.set([x, y, 0], i * 3);
        corInicio.set([p[2], p[3], p[4]], i * 3);
        atraso[i] = Math.random() * 0.12; // a foto inteira explode de uma vez (nada fica para trás)
        // direção: para longe do centro, girando como os braços de uma galáxia
        const ang = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.9;
        const r = alcance * (0.18 + Math.pow(Math.random(), 0.7) * 0.95);
        explosao.set([ang, r, -2 + Math.random() * 4.5], i * 3);
      } else {
        // orbes: saem dos braços da galáxia, lá no fundo
        const a = Math.random() * Math.PI * 2;
        const r = 3 + Math.random() * 9;
        inicio.set([Math.cos(a) * r, -1.5 + Math.sin(a) * r * 0.35, -9 + Math.sin(a) * r * 0.5], i * 3);
        corInicio.set([orbe.r, orbe.g, orbe.b], i * 3);
        atraso[i] = Math.random() * 0.35;
        explosao.set([Math.random() * Math.PI * 2, alcance * (0.3 + Math.random() * 0.8), -3 + Math.random() * 3], i * 3);
      }
      giro[i] = 0.8 + Math.random() * 1.6;
    }
    // saída: depois do desenho, as estrelas correm para fora da tela, pela direita
    const saida = new Float32Array(N * 3);
    const atrasoSaida = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      saida.set([viewport.width / 2 + 0.5 + Math.random() * 3, (Math.random() - 0.5) * viewport.height * 0.9, -1 - Math.random() * 5], i * 3);
      atrasoSaida[i] = (1 - (fim[i * 3 + 1] - area.y) / altura - 0.5) * 0.3 + Math.random() * 0.3;
    }
    const pos = inicio.slice();
    const cor = new Float32Array(N * 3);
    return { cx, cy, explosao, inicio, fim, saida, atrasoSaida, corInicio, atraso, giro, pos, cor, vel: new Float32Array(N * 3), tinta, lima };
  }, [alvos, area.x, area.y, area.altura, areaFoto.x, areaFoto.y, areaFoto.altura, viewport.width, viewport.height]);

  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    if (!dados || !pontos.current) return;
    const d = Math.min(dt, 0.1);
    const t = state.clock.elapsedTime;
    const e = estagio.current;
    const m = clamp01(e); // 0 foto → 1 desenho
    const m2 = clamp01((e - 1.02) / 0.6); // 1 desenho → estrelas saindo pela direita
    const indo = e > 1;
    const brilhoSaida = suave(clamp01((e - 1) / 0.04)) * (1 - suave(clamp01((m2 - 0.7) / 0.3)));
    const { cx, cy, explosao, inicio, fim, saida, atrasoSaida, corInicio, atraso, giro, pos, vel, cor, tinta, lima } = dados;
    const amort = Math.pow(0.86, d * 60);
    // a foto some rápido e as partículas assumem; no fim elas dão lugar ao desenho de verdade
    const brilhoFoto = suave(clamp01(m * 8));
    const sumir = 1 - suave(clamp01((m - 0.7) / 0.25)); // chegam na borda e se apagam (a galáxia assume)

    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      let hx, hy, hz, k, voo;
      const ang = t * giro[i] + i;
      if (!indo) {
        // 1) a foto explode numa galáxia de estrelas que gira pela tela; 2) as estrelas se juntam no quadro
        const q = clamp01((m - atraso[i] * 0.5) / (1 - atraso[i] * 0.5));
        const b = 1 - Math.pow(1 - clamp01(q / 0.22), 3); // estouro rápido, freando no fim
        const c = suave(clamp01((q - 0.55) / 0.4)); // depois de flutuar, vão para o quadro
        k = c;
        voo = b * (1 - c);
        const [a0, r0, z0] = [explosao[i3], explosao[i3 + 1], explosao[i3 + 2]];
        const a = a0 + b * 0.9 + voo * t * 0.12 * (1.4 - r0 / 6); // gira: as de dentro mais rápido
        const ex = cx + Math.cos(a) * r0, ey = cy + Math.sin(a) * r0 * 0.72, ez = z0;
        const bx = inicio[i3] + (ex - inicio[i3]) * b, by = inicio[i3 + 1] + (ey - inicio[i3 + 1]) * b, bz = inicio[i3 + 2] + (ez - inicio[i3 + 2]) * b;
        const raio = voo * 0.08 * giro[i];
        hx = bx + (fim[i3] - bx) * c + Math.cos(ang) * raio;
        hy = by + (fim[i3 + 1] - by) * c + Math.sin(ang) * raio;
        hz = bz + (fim[i3 + 2] - bz) * c;
      } else {
        // o desenho vira estrela de novo e corre para fora da tela
        const k2 = suave(clamp01((m2 * 1.4 - atrasoSaida[i]) / 0.8));
        voo = Math.sin(Math.PI * k2);
        k = 1;
        const raio = voo * (0.3 + giro[i] * 0.4);
        hx = fim[i3] + (saida[i3] - fim[i3]) * k2 + Math.cos(ang) * raio;
        hy = fim[i3 + 1] + (saida[i3 + 1] - fim[i3 + 1]) * k2 + Math.sin(ang) * raio * 0.6;
        hz = fim[i3 + 2] + (saida[i3 + 2] - fim[i3 + 2]) * k2;
      }

      vel[i3] = (vel[i3] + (hx - pos[i3]) * 9 * d) * amort;
      vel[i3 + 1] = (vel[i3 + 1] + (hy - pos[i3 + 1]) * 9 * d) * amort;
      vel[i3 + 2] = (vel[i3 + 2] + (hz - pos[i3 + 2]) * 9 * d) * amort;
      pos[i3] += vel[i3] * d * 4;
      pos[i3 + 1] += vel[i3 + 1] * d * 4;
      pos[i3 + 2] += vel[i3 + 2] * d * 4;

      // cor: da foto (ou verde da galáxia) para o traço claro, passando pelo lima no voo
      let luz;
      if (!indo) {
        // as cores da foto viram estrelas (brancas, verdes e lima) e piscam enquanto voam
        tmp.setRGB(corInicio[i3], corInicio[i3 + 1], corInicio[i3 + 2]).lerp(i % 3 ? tinta : lima, Math.min(1, voo * 1.2)).lerp(tinta, k);
        const pisca = 1 - voo * 0.45 * (0.5 + 0.5 * Math.sin(t * (2 + giro[i] * 3) + i));
        luz = (i < N_FOTO ? brilhoFoto * (1 + voo * 0.6) : 0.35 + 0.65 * Math.max(k, voo)) * pisca * sumir;
      } else {
        tmp.copy(tinta).lerp(lima, Math.min(1, voo * 1.5));
        luz = 0 * brilhoSaida;
      }
      cor[i3] = tmp.r * luz;
      cor[i3 + 1] = tmp.g * luz;
      cor[i3 + 2] = tmp.b * luz;
    }
    const g = pontos.current.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  if (!dados) return null;
  return (
    <points ref={pontos} frustumCulled={false} key={`${area.x}|${area.y}|${area.altura}|${viewport.width}`}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={dados.pos} count={N} itemSize={3} />
        <bufferAttribute attach="attributes-color" array={dados.cor} count={N} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.045} vertexColors depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
