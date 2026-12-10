// Game feel for the live workout: particles from the moving joint, counter slam, floating XP, combo flame,
// shake, milestone callouts and the exercise-complete banner. Visual only: stored XP math is untouched.
import confetti from "canvas-confetti";
import * as bus from "../bus.js";
import { bonusForRep, milestoneFor, multiplier, tierName, xpForRep } from "./combo.js";
import { fxSound } from "./sounds.js";
import "./juice.css";

const COMBO_BREAK_MS = 6000;
const MAX_PARTICLES = 150;
const COLORS = ["#0fb5a3", "#fe932c", "#f6c445"];
const GOLD = ["#f6c445", "#ffe08a", "#fff3b8", "#fe932c"];

// MediaPipe landmark indices of the part that moves for each exercise.
const JOINTS = {
  shrug: [11, 12],
  armRaise: [15, 16],
  neckTilt: [7, 8],
  sideBend: [11, 12],
  twist: [11, 12],
  chestOpener: [13, 14],
  sitToStand: [23, 24], // hips
  squat: [25, 26],
  pushup: [13, 14],
  situp: [11, 12], // shoulders: they curl up
};

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * @param {{container: HTMLElement, video: HTMLVideoElement, xpEl: HTMLElement, boxEl: HTMLElement, counterEl: HTMLElement}} o
 */
export function createJuice({ container, video, xpEl, boxEl, counterEl }) {
  const layer = document.createElement("div");
  layer.className = "fx-layer";
  const cv = document.createElement("canvas");
  cv.className = "fx-canvas";
  const badge = document.createElement("div");
  badge.className = "fx-badge";
  layer.append(cv, badge);
  container.append(layer);
  const g = cv.getContext("2d");

  let W = 1;
  let H = 1;
  let dpr = 1;
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = layer.clientWidth || 1;
    H = layer.clientHeight || 1;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  };
  size();
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null;
  ro?.observe(layer);

  let particles = [];
  let rings = [];
  let raf = 0;
  let last = 0;
  let combo = 0;
  let mult = 1;
  let bonus = 0;
  let lastRepAt = performance.now();
  let lms = null;
  let lmsAt = 0;
  let jointIds = JOINTS.shrug;
  let disposed = false;
  const timeouts = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timeouts.delete(id);
      fn();
    }, ms);
    timeouts.add(id);
  };

  /** Landmark (0..1 of the video frame) -> pixel in the overlay, mirrored and object-cover cropped. */
  function toScreen(lm) {
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const s = Math.max(W / vw, H / vh);
    return { x: (1 - lm.x) * vw * s + (W - vw * s) / 2, y: lm.y * vh * s + (H - vh * s) / 2 };
  }
  function jointPos() {
    if (lms && performance.now() - lmsAt < 1500) {
      const pts = jointIds.map((i) => lms[i]).filter((p) => p && (p.visibility ?? 1) > 0.3);
      if (pts.length) {
        const c = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
        return toScreen(c);
      }
    }
    return { x: W * (0.4 + Math.random() * 0.2), y: H * (0.38 + Math.random() * 0.1) };
  }

  function burst(x, y, n, palette, power = 1) {
    if (reduced()) return;
    for (let i = 0; i < n && particles.length < MAX_PARTICLES; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (120 + Math.random() * 380) * power;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120 * power,
        life: 0,
        max: 0.5 + Math.random() * 0.5,
        r: 3 + Math.random() * 5 * power,
        c: palette[(Math.random() * palette.length) | 0],
        star: Math.random() < 0.35,
      });
    }
    start();
  }
  function ring(x, y, color, big) {
    if (reduced()) return;
    rings.push({ x, y, life: 0, max: 0.45, r: big ? 120 : 70, color });
    start();
  }

  function start() {
    if (!raf && !disposed) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? r * 0.45 : r * 1.3;
      const a = (i / 8) * Math.PI * 2;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
  }
  function frame(now) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    particles = particles.filter((p) => (p.life += dt) < p.max);
    for (const p of particles) {
      p.vy += 900 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.life / p.max;
      g.globalAlpha = Math.min(1, k * 1.4);
      g.fillStyle = p.c;
      if (p.star) star(g, p.x, p.y, p.r * k + 1);
      else {
        g.beginPath();
        g.arc(p.x, p.y, p.r * k + 1, 0, Math.PI * 2);
        g.fill();
      }
    }
    rings = rings.filter((r) => (r.life += dt) < r.max);
    for (const r of rings) {
      const k = r.life / r.max;
      g.globalAlpha = 1 - k;
      g.strokeStyle = r.color;
      g.lineWidth = 6 * (1 - k) + 1;
      g.beginPath();
      g.arc(r.x, r.y, 10 + r.r * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    if (particles.length || rings.length) raf = requestAnimationFrame(frame);
  }

  function shake(amp = 4) {
    if (reduced()) return;
    container.style.setProperty("--fx-amp", `${amp}px`);
    container.classList.remove("fx-shake");
    void container.offsetWidth;
    container.classList.add("fx-shake");
  }
  container.addEventListener("animationend", (e) => e.target === container && container.classList.remove("fx-shake"));

  function slam() {
    if (reduced()) return;
    boxEl.animate(
      [
        { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(254,147,44,0.7)" },
        { transform: "scale(1.5)", offset: 0.18, boxShadow: "0 0 0 4px rgba(254,147,44,0.6)" },
        { transform: "scale(0.88, 0.8)", offset: 0.42 },
        { transform: "scale(1.06, 1.1)", offset: 0.62, boxShadow: "0 0 0 16px rgba(254,147,44,0.15)" },
        { transform: "scale(1)", boxShadow: "0 0 0 24px rgba(254,147,44,0)" },
      ],
      { duration: 480, easing: "ease-out" },
    );
    counterEl.animate([{ filter: "brightness(2)" }, { filter: "brightness(1)" }], { duration: 300 });
  }

  function rel(el) {
    const a = layer.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 };
  }
  function floatXp(from, amount) {
    const el = document.createElement("div");
    el.className = "fx-xp";
    el.textContent = `+${amount} XP`;
    layer.append(el);
    const to = rel(xpEl);
    const sx = Math.max(40, Math.min(W - 40, from.x));
    const fy = Math.max(30, from.y - 30);
    const done = () => {
      el.remove();
      xpPop();
    };
    if (reduced()) {
      el.style.transform = `translate(${sx}px, ${fy}px)`;
      later(done, 500);
      return;
    }
    el.animate(
      [
        { transform: `translate(${sx - 30}px, ${fy}px) scale(0.4)`, opacity: 0 },
        { transform: `translate(${sx - 30}px, ${fy - 50}px) scale(1.3)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${sx - 30}px, ${fy - 56}px) scale(1.1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${to.x - 24}px, ${to.y - 10}px) scale(0.6)`, opacity: 0.9 },
      ],
      { duration: 850, easing: "ease-in-out", fill: "forwards" },
    ).onfinish = done;
  }
  function xpPop() {
    if (disposed || reduced()) return;
    xpEl.animate([{ transform: "scale(1)" }, { transform: "scale(1.4)", offset: 0.35 }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
  }

  function callout(text, gold = false) {
    const el = document.createElement("div");
    el.className = `fx-callout${gold ? " gold" : ""}`;
    el.textContent = text;
    layer.append(el);
    el.addEventListener("animationend", () => el.remove());
  }

  function paintBadge(popIt) {
    if (mult < 2) {
      badge.classList.remove("on", "lost");
      return;
    }
    badge.classList.remove("lost");
    badge.classList.add("on");
    badge.innerHTML = `<span class="material-symbols-outlined fx-flame" aria-hidden="true">local_fire_department</span><span>${tierName(mult)} x${mult}!<small>${combo} CLEAN IN A ROW</small></span>`;
    if (popIt && !reduced()) {
      const from = popIt === "tier" ? "scale(0.3) rotate(-12deg)" : "scale(0.92)";
      badge.animate(
        [{ transform: from }, { transform: `scale(${popIt === "tier" ? 1.35 : 1.15}) rotate(3deg)`, offset: 0.5 }, { transform: "scale(1) rotate(0)" }],
        { duration: popIt === "tier" ? 420 : 260, easing: "cubic-bezier(0.2,1.4,0.4,1)" },
      );
    }
  }

  function breakCombo() {
    if (combo === 0) return;
    const had = mult >= 2;
    combo = 0;
    mult = 1;
    if (had) {
      badge.classList.add("lost");
      fxSound.lost();
      shake(3);
      later(() => !disposed && mult < 2 && badge.classList.remove("on", "lost"), 650);
    } else paintBadge(false);
    bus.post({ type: "combo", combo: 0 });
  }

  const pauseTimer = setInterval(() => {
    if (combo > 0 && performance.now() - lastRepAt > COMBO_BREAK_MS) breakCombo();
  }, 500);

  return {
    get bonusXp() {
      return bonus;
    },
    setLandmarks(l) {
      if (l) {
        lms = l;
        lmsAt = performance.now();
      }
    },
    /** New exercise: pick which joint to emit from; do not count the setup time as a pause. */
    setExercise(id) {
      jointIds = JOINTS[id] ?? JOINTS.shrug;
      lastRepAt = performance.now();
    },
    /** A form issue shows: the combo is gone. */
    issue() {
      breakCombo();
    },
    rep({ count, target, clean, label }) {
      lastRepAt = performance.now();
      const prev = mult;
      if (clean) {
        combo++;
        mult = multiplier(combo);
      } else breakCombo();
      bonus += bonusForRep(mult);
      const p = jointPos();
      if (clean) {
        burst(p.x, p.y, 26, GOLD, 1.2);
        ring(p.x, p.y, "#f6c445", true);
      } else {
        burst(p.x, p.y, 14, COLORS, 0.8);
        ring(p.x, p.y, "#0fb5a3", false);
      }
      slam();
      floatXp(p, xpForRep(mult));
      paintBadge(mult > prev ? "tier" : clean && mult >= 2 ? "beat" : false);
      if (mult > prev) {
        shake(6);
        fxSound.combo(mult);
        burst(W * 0.82, H * 0.28, 30, GOLD, 1.1);
        bus.post({ type: "combo", combo });
      }
      const text = milestoneFor({ count, target });
      if (text) callout(text);
      bus.post({ type: "rep", count, target, clean, combo, exercise: label });
    },
    /** All reps of an exercise are in. */
    exerciseDone({ label, perfect }) {
      // The banner owns the moment: clear any callout still floating ("Last two, eda!").
      layer.querySelectorAll(".fx-callout").forEach((c) => c.remove());
      const el = document.createElement("div");
      el.className = "fx-banner";
      el.innerHTML = `${label.toUpperCase()} DONE!${perfect ? "<small>PERFECT SET!</small>" : ""}`;
      layer.append(el);
      el.addEventListener("animationend", () => el.remove());
      shake(8);
      fxSound.drumroll();
      const fire = () =>
        confetti({
          particleCount: perfect ? 140 : 90,
          spread: 90,
          startVelocity: 48,
          origin: { y: 0.65 },
          colors: COLORS.concat("#ffffff"),
          disableForReducedMotion: true,
          zIndex: 300,
        });
      later(fire, 700);
    },
    dispose() {
      disposed = true;
      clearInterval(pauseTimer);
      for (const t of timeouts) clearTimeout(t);
      cancelAnimationFrame(raf);
      ro?.disconnect();
      container.classList.remove("fx-shake");
      layer.remove();
    },
  };
}
