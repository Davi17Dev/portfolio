// Modo jogo: anda com o boneco e leva a câmera atrás dele. Só contas; o boneco e os controles estão em Jogo.jsx.
import { Euler, MathUtils } from "three";
import { andar, recuo } from "./colisao.js";

const VEL = 3.5, GIRO = 2.1, ATRAS = 3, ALTO = 1.7; // m/s, rad/s das setas, recuo da câmera e altura para onde ela olha
// a: rumo da câmera (0 = norte, positivo para a direita); p: inclinação; corpo: rumo do boneco
export const novoJogo = (pos, a) => ({ x: pos.x, z: pos.z, a, p: -0.16, corpo: a, vel: 0, passada: 0, d: ATRAS, foto: -1, i: 0, volta: false, longe: false, teclas: new Set(), joyX: 0, joyY: 0, euler: new Euler(0, 0, 0, "YXZ") });

export function passoJogo(j, dt, circulos, camera) {
  const t = j.teclas, tem = (k) => (t.has(k) ? 1 : 0);
  j.a += GIRO * dt * (tem("ArrowRight") - tem("ArrowLeft"));
  let lado = tem("KeyD") - tem("KeyA") + j.joyX, frente = Math.max(tem("KeyW"), tem("ArrowUp")) - Math.max(tem("KeyS"), tem("ArrowDown")) + j.joyY;
  const forca = Math.min(1, Math.hypot(lado, frente)), s = Math.sin(j.a), c = Math.cos(j.a);
  j.vel += (forca * VEL - j.vel) * (1 - Math.exp(-dt * 12));
  if (forca > 0.05) {
    const quer = j.a + Math.atan2(lado, frente), dif = quer - j.corpo;
    j.corpo += Math.atan2(Math.sin(dif), Math.cos(dif)) * (1 - Math.exp(-dt * 12));
    const x = j.x, z = j.z;
    andar(j, Math.sin(quer) * j.vel * dt, -Math.cos(quer) * j.vel * dt, circulos);
    j.passada += Math.hypot(j.x - x, j.z - z) * 5.5; // as pernas acompanham o chão: parado na parede, não marcha
  } else j.vel = 0;
  j.andando = forca > 0.05;
  const max = recuo(j.x, j.z, -s, c, ATRAS, circulos);
  j.d = Math.min(max, j.d + 4 * dt); // chega perto na hora, afasta devagar
  const cp = Math.cos(j.p);
  camera.position.set(j.x - s * cp * j.d, ALTO - Math.sin(j.p) * j.d, j.z + c * cp * j.d);
  j.euler.set(j.p, -j.a, 0);
}
export const olharJogo = (j, dx, dy) => { j.a += dx * 0.005; j.p = MathUtils.clamp(j.p - dy * 0.004, -0.55, 0.42); };
