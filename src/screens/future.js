// Future you: the onboarding selfie -> OpenAI image edit -> "you after 90 days of streak" with a before/after slider.
import { $, str } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
import { tabBar, toast } from "../ui/shell.js";
import tpl from "../templates/future.tpl?raw";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { captureHead } from "../face/selfie.js";
import { postAi } from "../ai/api.js";
import { shareImage } from "../ai/share.js";
import { SCENES, TIPS, cacheGet, cacheSet, captionFor, flattenSelfie, isScene } from "../ai/future.js";

const chipClass = (on) =>
  `h-10 px-3 rounded-full border-2 font-label-lg text-label-lg inline-flex items-center gap-1.5 active:translate-y-0.5 transition-all duration-150 ${
    on ? "bg-primary-container border-primary text-on-primary" : "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
  }`;

export function render(app) {
  view(app, tpl, { tabbar: tabBar("buddy") });
  const q = (s) => $(s, app);
  let alive = true;
  let stream = null;
  let busy = false;
  let scene = "marine";
  let selfie = store.get().profile?.photo ?? null;
  let result = null; // data URL of the latest future image
  let tipTimer = null;

  const show = (sel, on) => q(sel).classList.toggle("hidden", !on);
  const showError = (msg) => {
    const el = q("[data-error]");
    el.textContent = msg ?? "";
    el.classList.toggle("hidden", !msg);
  };

  const chips = q("[data-chips]");
  function paintChips() {
    chips.innerHTML = "";
    for (const s of SCENES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = chipClass(s.id === scene);
      b.dataset.scene = s.id;
      b.setAttribute("aria-pressed", String(s.id === scene));
      b.disabled = busy;
      b.innerHTML = `<span class="material-symbols-outlined text-[18px]"></span><span></span>`;
      b.firstChild.textContent = s.icon;
      b.lastChild.textContent = s.label;
      b.onclick = () => {
        scene = s.id;
        paintChips();
      };
      chips.append(b);
    }
  }

  function paint() {
    const cam = Boolean(stream);
    show("[data-video]", cam);
    show("[data-empty]", !selfie && !cam && !busy);
    show("[data-snap]", cam || !selfie);
    q("[data-snap-label]").textContent = cam ? "Snap" : "Take selfie";
    show("[data-actions]", Boolean(selfie) && !cam);
    q("[data-again]").lastChild.textContent = result ? "Make another" : "Draw future me";
    q("[data-again]").disabled = busy;
    q("[data-share]").disabled = busy || !result;
    q("[data-share]").classList.toggle("hidden", !result);
    q("[data-actions]").classList.toggle("grid-cols-2", Boolean(result));
    q("[data-again]").disabled = busy;
    const before = q("[data-before]");
    const after = q("[data-after]");
    const both = Boolean(result && selfie && !cam);
    if (selfie) before.src = selfie;
    if (result) after.src = result;
    show("[data-after]", both);
    show("[data-after-tag]", both);
    show("[data-before-wrap]", Boolean(selfie) && !cam);
    show("[data-handle]", both);
    show("[data-slider]", both);
    q("[data-before-wrap]").style.clipPath = both ? `inset(0 ${100 - Number(q("[data-slider]").value)}% 0 0)` : "none";
    const cap = q("[data-caption]");
    cap.textContent = both ? captionFor(scene) : "";
    cap.classList.toggle("hidden", !both);
    paintChips();
  }

  q("[data-slider]").oninput = (e) => {
    const v = Number(e.target.value);
    q("[data-before-wrap]").style.clipPath = `inset(0 ${100 - v}% 0 0)`;
    q("[data-handle]").style.left = `${v}%`;
  };

  function startBusy() {
    busy = true;
    show("[data-busy]", true);
    const slot = q("[data-buddy-slot]");
    slot.innerHTML = str(buddyHtml({ size: 72, idle: false, photo: selfie }));
    let i = 0;
    const tip = q("[data-tip]");
    tip.textContent = TIPS[0];
    tipTimer = setInterval(() => {
      tip.textContent = TIPS[++i % TIPS.length];
      bounce(slot, 1.2);
    }, 3500);
    bounce(slot, 1.5);
    paint();
  }
  function endBusy() {
    busy = false;
    clearInterval(tipTimer);
    show("[data-busy]", false);
    paint();
  }

  async function generate() {
    if (busy || !selfie) return;
    showError("");
    startBusy();
    try {
      const out = await postAi("future", { image: selfie, scene }, 130000);
      if (!alive) return;
      result = out.image;
      await cacheSet("last", { image: result, selfie, scene });
    } catch (err) {
      if (alive) showError(err.message);
    }
    if (alive) endBusy();
  }

  async function share() {
    try {
      const how = await shareImage(result, `${captionFor(scene)} #FitBuddy`, "fitbuddy-future-me.png");
      if (how === "downloaded") toast("Picture saved", { iconName: "download", sub: "Show it off, machane!" });
    } catch (err) {
      showError(err.message);
    }
  }

  async function snap() {
    const video = q("[data-video]");
    const btn = q("[data-snap]");
    if (!stream) {
      showError("");
      btn.disabled = true;
      try {
        const s = await openCamera(video, "user");
        if (!alive) return stopCamera(s);
        stream = s;
      } catch {
        showError("Camera is off. Allow camera access and try again.");
      }
      btn.disabled = false;
      paint();
      return;
    }
    const { dataUrl } = await captureHead(video);
    selfie = dataUrl;
    result = null;
    stopCamera(stream);
    stream = null;
    paint();
  }

  q("[data-snap]").onclick = snap;
  q("[data-again]").onclick = generate;
  q("[data-share]").onclick = share;
  for (const b of app.querySelectorAll("[data-close]")) b.onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/buddy"));
  paint();

  // Load the saved picture in the background so the screen shows instantly and cleanup is registered at once.
  (async () => {
    const cached = await cacheGet("last");
    if (!alive || stream || busy) return;
    if (cached?.image) {
      result = cached.image;
      selfie = cached.selfie ?? selfie;
      if (isScene(cached.scene)) scene = cached.scene;
    }
    if (selfie) selfie = await flattenSelfie(selfie).catch(() => selfie);
    if (alive && !stream && !busy) paint();
  })();

  return () => {
    alive = false;
    clearInterval(tipTimer);
    stopCamera(stream);
  };
}
