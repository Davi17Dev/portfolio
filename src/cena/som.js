// Efeitos sonoros sintetizados na hora (Web Audio), sem arquivos de áudio.
// O navegador só libera som depois de um clique, toque ou tecla: rolar a página não conta.
let ctx = null;
let ligado = true;

function contexto() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

export function desbloquearSom() {
  const c = contexto();
  if (c && c.state === "suspended") c.resume();
}

export const somLigado = () => ligado;
export function ligarSom(v) {
  ligado = v;
  if (v) desbloquearSom();
}

if (typeof window !== "undefined") {
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => addEventListener(ev, desbloquearSom, { passive: true }));
}

function pronto() {
  if (!ligado) return null;
  const c = contexto();
  return c && c.state === "running" ? c : null;
}

/** "Piu!" de pistola de brinquedo. */
export function tocarTiro() {
  const c = pronto();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  o.type = "square";
  o.frequency.setValueAtTime(1500, t);
  o.frequency.exponentialRampToValueAtTime(170, t + 0.22);
  f.type = "lowpass";
  f.frequency.value = 2800;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.14, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  o.connect(f).connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 0.3);
}

/** Boneco de plástico se desmontando: um "pof" grave e várias pecinhas estalando e quicando. */
export function tocarExplosao() {
  const c = pronto();
  if (!c) return;
  const t0 = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(240, t0);
  o.frequency.exponentialRampToValueAtTime(55, t0 + 0.2);
  g.gain.setValueAtTime(0.32, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + 0.3);

  const n = Math.floor(c.sampleRate * 0.04);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  for (let k = 0; k < 28; k++) {
    const t = t0 + 0.02 + Math.pow(k / 28, 1.7) * 1.0 + Math.random() * 0.025;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = 0.7 + Math.random() * 1.3;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800 + Math.random() * 3800;
    bp.Q.value = 5 + Math.random() * 9;
    const gg = c.createGain();
    gg.gain.value = Math.max(0.05, 0.55 - k / 55) * (0.6 + Math.random() * 0.6);
    s.connect(bp).connect(gg).connect(c.destination);
    s.start(t);
  }
}

/** "Plim" curtinho quando o Funko aparece. */
export function tocarPop() {
  const c = pronto();
  if (!c) return;
  const t = c.currentTime;
  [660, 990].forEach((fr, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(fr, t + i * 0.07);
    g.gain.setValueAtTime(0.0001, t + i * 0.07);
    g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.07 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.3);
    o.connect(g).connect(c.destination);
    o.start(t + i * 0.07);
    o.stop(t + i * 0.07 + 0.35);
  });
}
