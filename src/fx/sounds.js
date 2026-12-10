// Extra game sounds (Web Audio synth): rising soft drum roll, combo chime, combo-lost thud. Kept quiet and rounded: soft attacks, gentle decay, low gain.
import * as store from "../store.js";

let ctx;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
const enabled = () => store.get().settings?.sound !== false;

function hit(c, at, pitch, gain) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.frequency.setValueAtTime(pitch * 1.5, at);
  osc.frequency.exponentialRampToValueAtTime(pitch, at + 0.06);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain * 0.4, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
  osc.connect(g).connect(c.destination);
  osc.start(at);
  osc.stop(at + 0.2);
  const len = Math.floor(c.sampleRate * 0.04);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const n = c.createBufferSource();
  n.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1500;
  const ng = c.createGain();
  ng.gain.value = gain * 0.1;
  n.connect(bp).connect(ng).connect(c.destination);
  n.start(at);
}

function safe(fn) {
  if (!enabled()) return;
  try {
    fn(ac());
  } catch {
    /* no audio */
  }
}

export const fxSound = {
  /** Accelerating, rising drum roll ending in a big hit (~0.85 s). */
  drumroll() {
    safe((c) => {
      const t = c.currentTime;
      let at = 0;
      let step = 0.12;
      let i = 0;
      while (at < 0.7) {
        hit(c, t + at, 130 + i * 9, 0.35 + at * 0.5);
        at += step;
        step = Math.max(0.035, step * 0.82);
        i++;
      }
      hit(c, t + 0.78, 95, 1);
      hit(c, t + 0.78, 190, 0.6);
    });
  },
  /** Bright rising ping; higher tier = higher notes. */
  combo(tier = 2) {
    safe((c) => {
      const t = c.currentTime;
      const base = 520 * Math.pow(1.122, (tier - 2) * 3);
      [1, 1.25, 1.5].forEach((m, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.value = base * m;
        g.gain.setValueAtTime(0.0001, t + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.1, t + i * 0.07 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.3);
        o.connect(g).connect(c.destination);
        o.start(t + i * 0.07);
        o.stop(t + i * 0.07 + 0.3);
      });
    });
  },
  lost() {
    safe((c) => {
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(260, t);
      o.frequency.exponentialRampToValueAtTime(130, t + 0.25);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.32);
    });
  },
};
