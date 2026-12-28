// A câmera do palácio. Um dono por vez: o corte escuro, o jogo, a viagem (do salão a um quarto e de volta) ou a régua da rolagem.
import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CHEGADA, DIST, IDA, OLHO, SAI, SALAO, TOTAL, angulo, fim, fotoDaParada, inicio, local, marca, mola, paradaDaFoto, polar, quantiza, raioParede, rotaChegada, rotaIda, rotaVolta, trecho } from "./rotas.js";
import { lerCirculos, quartoDe } from "./colisao.js";
import { MOLDURA, VAO } from "./parede.js";
import { novoJogo, passoJogo } from "./jogo.js";

export const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const emPe = (w, h) => w < 760 || w < h;
const GRAUS = 180 / Math.PI, VIRA = 55 / GRAUS; // quanto a câmera vira para a porta na passagem
const VISTA = { w: 14.5, wPe: 8, h: 6 }; // metros de parede na vista geral (em pé cabe menos)
const PERTO = 8; // metros até onde aparece "Ver foto" no jogo; dá para ver a principal de trás do pódio
const suave = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// temporários: nada é alocado a cada quadro
const vA = new THREE.Vector3(), mat = new THREE.Matrix4(), qT = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0);
const T = {}, Ta = {}, IMAGEM = ["fov", "dx", "dy"];
const olhar = (de, para) => qT.setFromRotationMatrix(mat.lookAt(de, para, CIMA));
const virar = (a) => qT.setFromAxisAngle(CIMA, -a);

export default function Camera({ pontos, paredes, api, secao, cartao, fade, onEstado }) {
  const { camera, size } = useThree();
  const c = useMemo(() => {
    const curva = (r) => ({ curva: r, len: r.getLength() });
    return {
      s: null, v: 0, foto: -1, extra: -1, extraS: 0, lado: 1, cego: false, pula: true, viagem: null, volta: false, jogo: null,
      chegada: curva(rotaChegada(pontos)), ida: curva(rotaIda(pontos, 0)), circulos: lerCirculos(pontos),
      eixos: [0, 1, 2, 3, 4].map((i) => angulo(pontos[`obra_${i + 1}`])), R: raioParede(pontos, 0), curva,
      sobra: new THREE.Vector3(), // diferença entre onde a câmera estava e o trajeto novo; some em meio segundo
      m: { r: 0, a: 0, y: 0, fov: 55, dx: 0, dy: 0 }, vel: { r: 0, a: 0, y: 0, fov: 0, dx: 0, dy: 0 }, alvo: { r: 0, a: 0, y: 0, fov: 55, dx: 0, dy: 0 },
      dito: { fase: "", i: 0, foto: -1, perto: -1 },
    };
  }, [pontos]);

  const dizer = (fase, i, foto = -1, perto = -1) => {
    const d = c.dito;
    if (d.fase === fase && d.i === i && d.foto === foto && d.perto === perto) return;
    c.dito = { fase, i, foto, perto };
    onEstado(c.dito);
  };
  const altura = () => secao.current.firstElementChild.offsetHeight;
  const rolada = () => { const a = THREE.MathUtils.clamp(-secao.current.getBoundingClientRect().top / altura(), 0, TOTAL); return reduz ? quantiza(a) : a; };
  const rolarAte = (s) => window.scrollTo({ top: secao.current.getBoundingClientRect().top + scrollY + s * altura(), behavior: "instant" });
  // corte escuro de 0,4 s
  const corte = (aplicar) => {
    if (c.cego) return;
    c.cego = true;
    fade.current.style.opacity = 1;
    setTimeout(() => { aplicar(); c.cego = false; c.pula = true; if (fade.current) fade.current.style.opacity = 0; }, 200);
  };
  const cortarParaRolagem = () => corte(() => { c.s = rolada(); c.v = 0; c.volta = false; c.viagem = null; });
  const partir = (rota, s, qFim) => { c.viagem = { ...c.curva(rota), d: 0, s, qFim }; c.v = 0; soltar(rota.points[0]); };
  const soltar = (de) => c.sobra.subVectors(camera.position, de);

  api.current = {
    ir(i) {
      c.extra = -1;
      if (c.dito.fase === "salao" && !reduz) partir(rotaIda(pontos, i), inicio(i), c.eixos[i]);
      rolarAte(marca(i));
    },
    salao() { c.volta = c.dito.fase === "quarto" && !reduz; rolarAte(SALAO); },
    chegar: () => window.scrollTo({ top: secao.current.getBoundingClientRect().top + scrollY + SALAO * altura(), behavior: reduz ? "instant" : "smooth" }),
    // chega perto de uma foto; -1 volta a mostrar a parede toda
    abrir(i, foto) {
      if (c.jogo) {
        const j = c.jogo, longe = foto >= 0 && quartoDe(j.x, j.z) !== i, ver = () => { j.foto = foto; if (foto >= 0) j.i = i; };
        if (foto < 0) j.volta = true;
        if (longe || reduz || j.longe) corte(ver); else ver();
        j.longe = longe;
        return;
      }
      if (c.dito.fase !== "quarto") return;
      const n = paredes[i]?.length ?? 0, k = paradaDaFoto(foto, n), ver = () => {
        rolarAte(marca(i, k)); c.extraS = rolada();
        c.extra = foto >= 0 && fotoDaParada(k, n) !== foto ? foto : -1;
      };
      if (reduz) corte(() => { ver(); c.s = rolada(); }); else ver();
    },
    jogar() {
      const d = c.dito, i = d.fase === "quarto" ? d.i : -1;
      corte(() => { c.jogo = novoJogo(i < 0 ? { x: 0, z: 4 } : polar(c.R - DIST, c.eixos[i]), i < 0 ? 0 : c.eixos[i]); c.viagem = null; c.volta = false; api.current.jogo = c.jogo; });
    },
    sairDoJogo(depois) {
      const j = c.jogo;
      if (!j) return;
      corte(() => {
        const i = quartoDe(j.x, j.z);
        c.jogo = api.current.jogo = null; c.extra = -1;
        rolarAte(i < 0 ? SALAO : marca(i)); c.s = rolada(); c.v = 0;
        depois?.();
      });
    },
    jogo: c.jogo,
  };

  // anda `falta` metros com arranque e freio; devolve o quanto andou neste quadro
  const anda = (falta, max, dt) => {
    const quer = Math.sign(falta) * Math.min(max, Math.abs(falta) * 4), acel = max * 2 * dt;
    c.v = Math.abs(quer) < Math.abs(c.v) || quer * c.v < 0 ? quer : THREE.MathUtils.clamp(quer, c.v - acel, c.v + acel);
    return Math.abs(c.v * dt) > Math.abs(falta) ? falta : c.v * dt;
  };
  // ponto a d metros do começo, olhando 2,5 m à frente e, no fim, para o ângulo aFim
  const caminho = (r, d, aFim, norte) => {
    r.curva.getPointAt(Math.min(1, d / r.len), camera.position);
    r.curva.getPointAt(Math.min(1, (d + 2.5) / r.len), vA);
    const rumo = Math.atan2(vA.x - camera.position.x, camera.position.z - vA.z), f = suave((d - r.len + 3.5) / 3);
    const ini = norte ? suave(d / 2.5) : 1; // na régua, sai do salão olhando para o norte
    virar(f > 0.99 ? aFim : (rumo + Math.atan2(Math.sin(aFim - rumo), Math.cos(aFim - rumo)) * f) * ini);
  };

  useFrame((_, dtReal) => {
    const dt = Math.min(dtReal, 1 / 20), w = size.width, h = size.height, pe = emPe(w, h);
    const { m, vel, alvo: A } = c, pula = c.pula || reduz;
    if (c.s === null) c.s = rolada();
    let quadro = -2, qi = 0; // -2: sem parede para enquadrar; -1: a parede toda; 0 em diante: a foto
    const fovAndando = THREE.MathUtils.clamp(2 * Math.atan(1.35 / (w / h)) * GRAUS, 55, 80);
    A.fov = fovAndando; A.dx = A.dy = 0;

    if (c.jogo) {
      const j = c.jogo;
      if (j.foto >= 0) { quadro = j.foto; qi = j.i; dizer("jogo", j.i, j.foto); }
      else {
        vA.copy(camera.position);
        passoJogo(j, dt, c.circulos, camera);
        if (j.volta) { c.sobra.subVectors(vA, camera.position); j.volta = false; } // da foto para trás do boneco, sem pulo
        qT.setFromEuler(j.euler);
        A.fov = pe ? 70 : 60;
        const i = quartoDe(j.x, j.z);
        let perto = -1, menor = PERTO;
        for (let k = 0; k < (paredes[i]?.length ?? 0); k++) {
          const q = paredes[i][k], d = Math.hypot(j.x - q.raio * Math.sin(q.ang), j.z + q.raio * Math.cos(q.ang));
          if (d < menor) { menor = d; perto = k; }
        }
        dizer("jogo", i, -1, perto);
      }
    } else if (c.viagem) {
      const v = c.viagem;
      v.d += anda(v.len - v.d, 7.5, dt);
      caminho(v, v.d, v.qFim, false);
      dizer("andando", c.volta ? -1 : trecho(v.s, T).i);
      if (v.len - v.d < 0.12) { c.s = v.s; c.v = 0; soltar(camera.position); c.viagem = null; c.volta = false; }
    } else {
      const alvo = rolada();
      if (c.extra >= 0 && Math.abs(alvo - c.extraS) > 0.06) c.extra = -1; // rolou: volta a valer a régua
      if (!c.cego && !c.volta && (reduz ? alvo !== c.s : Math.abs(local(alvo) - local(c.s)) > 1)) cortarParaRolagem();
      trecho(c.s, T);
      if (T.tipo === "quarto") {
        qi = T.i; quadro = -1;
        const n = paredes[qi]?.length ?? 0;
        trecho(alvo, Ta);
        if (c.cego) quadro = c.foto;
        else if (Ta.tipo === "quarto" && Ta.i === qi && !c.volta) { c.s = alvo; quadro = c.extra >= 0 ? c.extra : Ta.k < 0 || !n ? -1 : fotoDaParada(Ta.k, n); }
        else if (Math.abs(m.r - (c.R - DIST)) < 0.25 && Math.abs(m.a - c.eixos[qi]) < 0.02) { // só sai do quarto depois de voltar à parada
          c.v = 0; quadro = -2;
          if (c.volta) partir(rotaVolta(pontos, qi), SALAO, 0);
          else { c.s = alvo > c.s ? fim(qi) : inicio(qi) - 1e-4; polar(c.R - DIST, c.eixos[qi], OLHO, vA); soltar(vA); }
        }
        c.foto = quadro;
        if (quadro > -2) dizer("quarto", qi, quadro);
      }
      if (T.tipo !== "quarto") {
        const de = T.i, ent = T.tipo !== "passagem", lo = ent ? 0 : fim(T.i) - 1e-4, hi = ent ? IDA : inicio(T.i + 1), arco = (c.eixos[1] - c.eixos[0]) * (c.R - DIST);
        const porTela = T.tipo === "chegada" ? c.chegada.len / CHEGADA : c.s < SAI ? 8 /* parada no salão: passa logo */ : ent ? c.ida.len / (IDA - SAI) : arco / (hi - lo);
        if (!c.cego && !reduz) {
          const falta = (THREE.MathUtils.clamp(alvo, lo, hi) - c.s) * porTela, d = anda(falta, T.tipo === "chegada" ? 28 : 7.5, dt);
          c.s += d / porTela;
          if (Math.abs(falta - d) < 0.12 && (alvo >= hi || (!ent && alvo <= lo))) { c.s = alvo >= hi ? hi : lo; }
          if (Math.abs(d) > 1e-4) c.lado = Math.sign(d);
        }
        trecho(c.s, T);
        if (T.tipo === "chegada") {
          const { curva, len } = c.chegada, d = T.u * len;
          curva.getPointAt(T.u, camera.position);
          curva.getPointAt(Math.min(1, (d + 8) / len), vA); // olha 8 m à frente; passando do fim, segue reto para o norte
          vA.z -= Math.max(0, d + 8 - len);
          vA.y = camera.position.y + (vA.y - camera.position.y) * 0.3;
          olhar(camera.position, vA);
          A.fov = (pe ? 70 : 55) + (fovAndando - (pe ? 70 : 55)) * suave((d - len + 12) / 12);
        } else if (ent) caminho(c.ida, (T.tipo === "ida" ? T.u : 1) * c.ida.len, c.eixos[0], true);
        else { // de porta em porta, no mesmo raio
          const u = T.tipo === "passagem" ? T.u : c.lado > 0 ? 1 : 0, a = c.eixos[de] + arco / (c.R - DIST) * u;
          polar(c.R - DIST, a, OLHO, camera.position);
          virar(a + c.lado * VIRA * suave(u / 0.3) * suave((1 - u) / 0.3));
        }
        const noSalao = c.s > CHEGADA - 0.04 && c.s < SAI + 0.1;
        dizer(noSalao ? "salao" : T.tipo === "chegada" ? "chegada" : "andando", ent ? 0 : T.i + (T.u > 0.5 ? 1 : 0));
      }
    }

    const el = cartao.current;
    if (quadro > -2 && el) { // enquadra a parede ou a foto na área livre: à direita do cartão no computador, acima dele no celular
      const esq = pe ? 0 : el.offsetLeft + el.offsetWidth, topo = 70, base = pe ? el.offsetTop : h - 24;
      const larg = w - esq - (pe ? 12 : 40), alt = Math.max(80, base - topo - 12), q = paredes[qi]?.[quadro], eixo = c.eixos[qi];
      let foco, prof, y; // distância focal em pixels, profundidade e altura do que se olha
      if (q) {
        const L = q.w + 2 * MOLDURA, H = q.h + 2 * MOLDURA, f0 = h / 2 / Math.tan(25 / GRAUS);
        prof = Math.max(2, Math.min(Math.max((L * f0) / larg, (H * f0) / alt), DIST - 0.3));
        foco = Math.min((larg * prof) / L, (alt * prof) / H);
        A.r = q.raio - prof; A.a = q.ang; A.y = y = q.y;
      } else { // as pontas da parede curva ficam mais perto que o meio
        const larguraVista = pe ? VISTA.wPe : VISTA.w, meia = larguraVista / 2 / c.R;
        prof = c.R * Math.cos(meia) - (c.R - DIST);
        foco = Math.min((larg / 2 / (c.R * Math.sin(meia))) * prof, (alt * prof) / VISTA.h);
        A.r = c.R - DIST; A.a = eixo; A.y = OLHO; y = VAO.y;
      }
      A.fov = 2 * Math.atan(h / 2 / foco) * GRAUS;
      A.dx = esq / 2;
      A.dy = h / 2 - ((y - A.y) * foco) / prof - (topo + base) / 2;
      if (pula) { m.r = A.r; m.a = A.a; m.y = A.y; vel.r = vel.a = vel.y = 0; }
      else { const t = quadro < 0 ? 0.35 : 0.42; mola(m, vel, "a", A.a, t, dt); mola(m, vel, "r", A.r, t, dt); mola(m, vel, "y", A.y, t, dt); }
      polar(m.r, m.a, m.y, camera.position);
      virar(m.a);
    } else {
      if (pula || quadro > -2 || c.sobra.lengthSq() < 1e-6) c.sobra.set(0, 0, 0); // com quadro: o cartão ainda não montou, espera parada
      camera.position.add(c.sobra); c.sobra.multiplyScalar(Math.exp(-dt * 6));
      m.r = Math.hypot(camera.position.x, camera.position.z); m.a = Math.atan2(camera.position.x, -camera.position.z); m.y = camera.position.y;
      vel.r = vel.a = vel.y = 0;
    }
    if (pula || (c.jogo?.foto < 0 && !c.sobra.lengthSq())) camera.quaternion.copy(qT); // no jogo quem suaviza é a mão de quem joga
    else camera.quaternion.rotateTowards(qT, Math.min(camera.quaternion.angleTo(qT) * (1 - Math.exp(-dt * 10)), 3.4 * dt));
    for (const k of IMAGEM) if (pula) { m[k] = A[k]; vel[k] = 0; } else mola(m, vel, k, A[k], 0.4, dt);
    camera.fov = m.fov;
    camera.setViewOffset(w, h, -m.dx, m.dy, w, h); // também atualiza a projeção
    if (!c.cego && (quadro === -2 || el)) c.pula = false;
  });
  return null;
}
