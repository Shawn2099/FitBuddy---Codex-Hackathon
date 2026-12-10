// Sound effects synthesised with Web Audio (no files, works offline): a chenda-style drum hit,
// a chenda melam roll for level-ups, and a soft pop for quick logs.
import * as store from "../store.js";

let ctx;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

const enabled = () => store.get().settings?.sound !== false;

function drum(at, { pitch = 140, gain = 0.8, slap = 0.5 } = {}) {
  const c = ac();
  // Body: pitched thump falling quickly.
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(pitch * 1.6, at);
  osc.frequency.exponentialRampToValueAtTime(pitch, at + 0.08);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain * 0.4, at + 0.01); // soft attack, no click
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
  osc.connect(g).connect(c.destination);
  osc.start(at);
  osc.stop(at + 0.4);
  // Stick slap: short filtered noise burst, the bright "ta" of the chenda.
  const len = Math.floor(c.sampleRate * 0.06);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const noise = c.createBufferSource();
  noise.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1400;
  const ng = c.createGain();
  ng.gain.value = slap * 0.2;
  noise.connect(bp).connect(ng).connect(c.destination);
  noise.start(at);
}

export const sfx = {
  /** Call from a user gesture once so mobile browsers allow audio. */
  unlock() {
    try {
      ac();
    } catch {
      /* no audio */
    }
  },
  rep() {
    if (!enabled()) return;
    const t = ac().currentTime;
    drum(t, { pitch: 150 });
  },
  melam() {
    if (!enabled()) return;
    const t = ac().currentTime;
    const pattern = [0, 0.12, 0.24, 0.3, 0.42, 0.54, 0.6, 0.72, 0.78, 0.84, 0.9, 1.05];
    pattern.forEach((dt, i) => drum(t + dt, { pitch: i % 3 === 0 ? 120 : 170, gain: 0.6, slap: 0.6 }));
  },
  pop() {
    if (!enabled()) return;
    const c = ac();
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.frequency.setValueAtTime(500, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  },
};

export function vibrate(pattern = 40) {
  if (store.get().settings?.vibration === false) return;
  navigator.vibrate?.(pattern);
}
