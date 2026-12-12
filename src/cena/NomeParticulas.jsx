import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { amostrarTexto, reamostrar } from "./texto.js";
import { VERDES } from "./paleta.js";
import { useMouseAtivo } from "./mouse.js";

const N = 2400; // menos pontos: o efeito fica mais legível
const cores = [new THREE.Color(VERDES.medio), new THREE.Color(VERDES.claro), new THREE.Color(VERDES.lima)];
const quente = new THREE.Color(VERDES.brilho);

/**
 * O nome em partículas com o efeito Vórtice 3D.
 * palavras: uma por estágio do scroll; as partículas voam de uma para a outra.
 * estagio: ref com o estágio atual (número com casas decimais).
 * area: { x, y, largura, alturaMax } em unidades da cena.
 */
export default function NomeParticulas({ palavras, estagio, area, estagioFinal }) {
  const { viewport, pointer } = useThree();
  const grupo = useRef();
  const pontos = useRef();
  const mouseAtivo = useMouseAtivo();
  const palavraAtual = useRef(-1);

  // alvos de cada palavra, já no tamanho e na posição da área
  const alvos = useMemo(
    () =>
      palavras.map((p) => {
        const pts = amostrarTexto(p);
        const aspecto = pts[0]?.[2] ?? 4; // largura / altura do texto
        const escala = Math.min(area.largura, area.alturaMax * aspecto);
        const r = reamostrar(pts, N);
        const arr = new Float32Array(N * 2);
        r.forEach(([x, y], i) => arr.set([x * escala + area.x, y * escala + area.y], i * 2));
        return arr;
      }),
    [palavras, area.x, area.y, area.largura, area.alturaMax]
  );

  const dados = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const vel = new Float32Array(N * 3);
    const cor = new Float32Array(N * 3);
    const base = new Float32Array(N * 3);
    const fuga = new Float32Array(N * 3); // para onde vão quando o nome se desfaz no fim
    for (let i = 0; i < N; i++) {
      pos.set([(Math.random() - 0.5) * 20, (Math.random() - 0.5) * 12, -6 - Math.random() * 6], i * 3);
      const c = cores[i % 3].clone().lerp(cores[(i + 1) % 3], Math.random() * 0.5);
      cor.set([c.r, c.g, c.b], i * 3);
      base.set([c.r, c.g, c.b], i * 3);
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 8;
      fuga.set([Math.cos(a) * r, Math.sin(a) * r * 0.6, -4 - Math.random() * 8], i * 3);
    }
    return { pos, vel, cor, base, fuga };
  }, []);

  const tmp = new THREE.Color();

  useFrame((state, dt) => {
    const d = Math.min(dt, 1 / 30); // passo pequeno: com a tela lenta a mola não treme
    const amort = Math.pow(0.9, d * 60);
    const t = state.clock.elapsedTime;
    const e = estagio.current;
    // o nome só aparece na abertura: as palavras trocam sozinhas e somem quando o scroll começa
    const idx = Math.floor(t / 3.4) % palavras.length;
    const sair = THREE.MathUtils.clamp((e - 0.05) / 0.35, 0, 1);
    const alvo = alvos[idx];
    const { pos, vel, cor, base, fuga } = dados;

    // troca de palavra: um "sopro" para as partículas saltarem antes de remontar
    if (idx !== palavraAtual.current) {
      if (palavraAtual.current !== -1) for (let i = 0; i < N; i++) vel[i * 3 + 2] += 2 + Math.random() * 3;
      palavraAtual.current = idx;
    }

    const ativo = mouseAtivo.current && sair < 0.5;
    const mx = (pointer.x * viewport.width) / 2;
    const my = (pointer.y * viewport.height) / 2;
    const raio = 0.9; // alcance do mouse

    // o nome inteiro inclina e gira na direção do mouse
    if (grupo.current) {
      const rx = ativo ? -pointer.y * 0.55 : Math.sin(t * 0.3) * 0.05;
      const ry = ativo ? pointer.x * 0.75 : Math.sin(t * 0.2) * 0.08;
      grupo.current.rotation.x += (rx - grupo.current.rotation.x) * Math.min(1, d * 5);
      grupo.current.rotation.y += (ry - grupo.current.rotation.y) * Math.min(1, d * 5);
    }

    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const hx = alvo[i * 2] + (fuga[i3] - alvo[i * 2]) * sair;
      const hy = alvo[i * 2 + 1] + (fuga[i3 + 1] - alvo[i * 2 + 1]) * sair;
      const hz = fuga[i3 + 2] * sair + Math.sin(t * 1.2 + i * 0.7) * 0.04;

      // mola mais fraca: dá para ver os pontos viajando de uma palavra para a outra
      let fx = (hx - pos[i3]) * 1.8;
      let fy = (hy - pos[i3 + 1]) * 1.8;
      let fz = (hz - pos[i3 + 2]) * 1.8;

      let calor = 0;
      if (ativo) {
        const dx = pos[i3] - mx;
        const dy = pos[i3 + 1] - my;
        const dist = Math.sqrt(dx * dx + dy * dy) + 1e-4;
        if (dist < raio) {
          const k = 1 - dist / raio;
          const k2 = k * k;
          calor = k;
          fz += k2 * 38; // salta para fora da tela
          fx += (-dy / dist) * k * 12 + (dx / dist) * k2 * 6; // redemoinho em volta do mouse
          fy += (dx / dist) * k * 12 + (dy / dist) * k2 * 6;
        }
      }

      vel[i3] = (vel[i3] + fx * d) * amort;
      vel[i3 + 1] = (vel[i3 + 1] + fy * d) * amort;
      vel[i3 + 2] = (vel[i3 + 2] + fz * d) * amort;
      pos[i3] += vel[i3] * d * 4;
      pos[i3 + 1] += vel[i3 + 1] * d * 4;
      pos[i3 + 2] += vel[i3 + 2] * d * 4;

      // cor: as que estão mais perto da câmera ficam lima/claras
      const brilho = Math.min(1, calor * 1.3 + Math.max(0, pos[i3 + 2]) * 0.25);
      tmp.setRGB(base[i3], base[i3 + 1], base[i3 + 2]).lerp(quente, brilho);
      cor[i3] += (tmp.r - cor[i3]) * 0.2;
      cor[i3 + 1] += (tmp.g - cor[i3 + 1]) * 0.2;
      cor[i3 + 2] += (tmp.b - cor[i3 + 2]) * 0.2;
    }

    if (pontos.current) {
      const g = pontos.current.geometry;
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
      pontos.current.material.opacity = 1 - sair * 0.7;
    }
  });

  return (
    <group ref={grupo} position={[area.x, area.y, 0]}>
      {/* as posições já estão em coordenadas da cena; o grupo só gira em volta do centro do nome */}
      <points ref={pontos} position={[-area.x, -area.y, 0]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={dados.pos} count={N} itemSize={3} />
          <bufferAttribute attach="attributes-color" array={dados.cor} count={N} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={area.ponto ?? 0.05} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}
