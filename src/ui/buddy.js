// Wobble-head buddy: the user's selfie head on a fixed cartoon body, bounced by a small damped spring.
import { html, raw } from "./html.js";
import * as store from "../store.js";

const DEFAULT_FACE = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ffd9b0"/><circle cx="35" cy="45" r="6" fill="#2b2d42"/><circle cx="65" cy="45" r="6" fill="#2b2d42"/><path d="M33 64 Q50 80 67 64" stroke="#2b2d42" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M0 22 Q50 -8 100 22 L100 0 L0 0Z" fill="#2b2d42"/></svg>`,
)}`;

function bodySvg(w) {
  return `<svg width="${w}" height="${w * 0.62}" viewBox="0 0 100 62" aria-hidden="true">
    <rect x="44" y="0" width="12" height="10" rx="4" fill="#f0c49a"/>
    <path d="M18 14 Q50 2 82 14 L86 50 Q50 58 14 50 Z" fill="#0fb5a3" stroke="#0b8c7e" stroke-width="3"/>
    <text x="50" y="38" font-family="Lexend" font-weight="800" font-size="15" fill="#fff" text-anchor="middle">FB</text>
    <rect x="4" y="16" width="14" height="30" rx="7" fill="#0fb5a3" stroke="#0b8c7e" stroke-width="3" transform="rotate(18 11 16)"/>
    <rect x="82" y="16" width="14" height="30" rx="7" fill="#0fb5a3" stroke="#0b8c7e" stroke-width="3" transform="rotate(-18 89 16)"/>
    <rect x="30" y="50" width="14" height="12" rx="5" fill="#2b2d42"/>
    <rect x="56" y="50" width="14" height="12" rx="5" fill="#2b2d42"/>
  </svg>`;
}

/** The selfie head (or the default cartoon face). */
export function buddyPhoto() {
  return store.get().profile?.photo || DEFAULT_FACE;
}

/** Buddy markup. size = head diameter in px. */
export function buddyHtml({ size = 96, idle = true, crown = false, id = "", photo = null } = {}) {
  photo = photo || store.get().profile?.photo || DEFAULT_FACE;
  return html`<button type="button" class="buddy ${idle ? "buddy-idle" : ""}" data-buddy ${id ? raw(`id="${id}"`) : ""} aria-label="Your buddy. Tap to log water, chai or a snack">
    ${crown ? html`<span class="material-symbols-outlined absolute -top-5 z-10 text-3xl text-gold" aria-hidden="true">workspace_premium</span>` : ""}
    <span class="buddy-head" style="width:${size}px;height:${size}px"><img src="${photo}" alt="" draggable="false" /></span>
    <span style="margin-top:-${Math.round(size * 0.08)}px">${raw(bodySvg(size * 0.9))}</span>
  </button>`;
}

const springs = new WeakMap();

/** Kick the head with a damped spring. strength ~1 for a rep, ~2.5 for a level-up. */
export function bounce(root, strength = 1) {
  const head = root?.querySelector?.(".buddy-head, [data-buddy-head]") ?? root;
  if (!head || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  head.parentElement?.classList.remove("buddy-idle");
  let s = springs.get(head);
  if (!s) {
    s = { y: 0, vy: 0, r: 0, vr: 0, running: false };
    springs.set(head, s);
  }
  s.vy -= 14 * strength;
  s.vr += (Math.random() < 0.5 ? -1 : 1) * 60 * strength;
  if (s.running) return;
  s.running = true;
  let last = performance.now();
  const k = 180; // stiffness
  const c = 9; // damping
  const tick = (now) => {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    s.vy += (-k * s.y - c * s.vy) * dt;
    s.y += s.vy * dt * 10;
    s.vr += (-k * s.r - c * s.vr) * dt;
    s.r += s.vr * dt;
    head.style.transform = `translateY(${s.y.toFixed(2)}px) rotate(${s.r.toFixed(2)}deg)`;
    if (Math.abs(s.y) + Math.abs(s.vy) + Math.abs(s.r) + Math.abs(s.vr) > 0.05) {
      requestAnimationFrame(tick);
    } else {
      head.style.transform = "";
      s.running = false;
    }
  };
  requestAnimationFrame(tick);
}
