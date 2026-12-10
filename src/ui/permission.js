// Friendly "camera / mic is blocked" screen shared by the workout, the buddy call and anywhere else that
// calls getUserMedia. Pure helpers (classify, platform, steps) are unit-tested; the card is plain DOM.

/** Map a getUserMedia error (or CameraError) to blocked | missing | busy | insecure | unknown. */
export function classifyMediaError(err, secure = globalThis.isSecureContext !== false) {
  if (!secure) return "insecure";
  if (err?.kind && ["blocked", "missing", "busy", "insecure", "unknown"].includes(err.kind)) return err.kind;
  const name = err?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "blocked";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "DevicesNotFoundError") return "missing";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "busy";
  if (name === "TypeError" && !globalThis.navigator?.mediaDevices) return "insecure"; // http: no mediaDevices at all
  return "unknown";
}

/** 'android' | 'ios' | 'desktop' from a user-agent string. */
export function detectPlatform(ua = globalThis.navigator?.userAgent ?? "", touchPoints = globalThis.navigator?.maxTouchPoints ?? 0) {
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1)) return "ios";
  return "desktop";
}

const SETTINGS_STEPS = {
  android: (thing) => [
    "Tap the lock icon (or the tune icon) left of the address bar.",
    `Tap Permissions, then ${thing}.`,
    "Choose Allow, come back here and tap Try again.",
  ],
  ios: (thing) => [
    'Tap the "aA" icon at the left of the address bar.',
    "Tap Website Settings.",
    `Set ${thing} to Allow, then tap Try again.`,
  ],
  desktop: (thing) => [
    "Click the lock (or camera) icon left of the address bar.",
    `Switch ${thing} to Allow.`,
    "Tap Try again (reload the page if it asks).",
  ],
};

/** @returns {{title:string, lead:string, icon:string, steps:string[]}} */
export function permissionCopy(kind, device = "camera", platform = detectPlatform()) {
  const thing = device === "microphone" ? "Microphone" : "Camera";
  const lower = thing.toLowerCase();
  if (kind === "missing") {
    return {
      title: `I can't find a ${lower}`,
      lead: `This device didn't show me a ${lower}.`,
      icon: device === "microphone" ? "mic_off" : "videocam_off",
      steps: [
        `Plug in a ${lower}, or check it isn't switched off.`,
        platform === "desktop" ? "Or open FitBuddy on your phone instead." : "Check no case or cover is blocking it.",
        "Come back and tap Try again.",
      ],
    };
  }
  if (kind === "busy") {
    return {
      title: `Your ${lower} is busy`,
      lead: "Another app seems to be using it right now.",
      icon: "block",
      steps: ["Close Zoom, Meet, Teams or other camera and call apps.", "Close other browser tabs using it.", "Tap Try again."],
    };
  }
  if (kind === "insecure") {
    return {
      title: `${thing} needs a secure link`,
      lead: "Browsers only allow it on https (or localhost).",
      icon: "https",
      steps: ["Open the https link from the laptop (the Cloudflare tunnel link).", "Scan its QR code on your phone.", "Come back and tap Try again."],
    };
  }
  const steps = (SETTINGS_STEPS[platform] ?? SETTINGS_STEPS.desktop)(thing);
  return {
    title: `${thing} is blocked`,
    lead: `FitBuddy needs your ${lower} ${device === "microphone" ? "so your buddy can hear you" : "to count your reps"}. It's off for this site right now. No stress, 3 quick steps.`,
    icon: device === "microphone" ? "mic_off" : "videocam_off",
    steps,
  };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * Show the blocked screen as a full-screen card on top of whatever is mounted.
 * @param {{kind?:string, error?:unknown, device?:'camera'|'microphone', platform?:string,
 *   onRetry:()=>void, fallback?:{label:string, icon?:string, onClick:()=>void}}} opts
 * @returns {{close:()=>void, el:HTMLElement}}
 */
export function showPermission({ kind, error, device = "camera", platform = detectPlatform(), onRetry, fallback }) {
  const k = kind ?? classifyMediaError(error);
  const c = permissionCopy(k, device, platform);
  const el = document.createElement("div");
  el.dataset.permission = k;
  el.className = "fixed inset-0 z-[100] bg-background overflow-y-auto flex flex-col items-center px-5 py-8";
  el.setAttribute("role", "alertdialog");
  el.setAttribute("aria-label", c.title);
  el.innerHTML = `<div class="w-full max-w-md my-auto flex flex-col gap-5">
<div class="flex flex-col items-center text-center gap-3">
<div class="w-20 h-20 rounded-full bg-error-container text-on-error-container flex items-center justify-center"><span class="material-symbols-outlined text-5xl" style="font-variation-settings: 'FILL' 1;">${esc(c.icon)}</span></div>
<h1 class="font-headline-md text-headline-md text-on-surface">${esc(c.title)}</h1>
<p class="font-body-lg text-body-lg text-on-surface-variant">${esc(c.lead)}</p>
</div>
<ol class="flex flex-col gap-3">${c.steps
    .map(
      (t, i) =>
        `<li class="flex items-start gap-3 bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-3.5"><span class="w-8 h-8 shrink-0 rounded-full bg-primary-container text-on-primary-container font-extrabold flex items-center justify-center">${i + 1}</span><span class="font-body-md text-body-md text-on-surface pt-1">${esc(t)}</span></li>`,
    )
    .join("")}</ol>
<div class="flex flex-col gap-3">
<button class="w-full h-14 rounded-xl bg-primary text-on-primary font-extrabold text-lg border-b-4 border-primary-dim flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-permission-retry="" type="button"><span class="material-symbols-outlined">refresh</span>Try again</button>
${
  fallback
    ? `<button class="w-full h-12 rounded-xl bg-surface-container-lowest text-on-surface font-extrabold border-2 border-surface-variant border-b-4 flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150" data-permission-fallback="" type="button"><span class="material-symbols-outlined">${esc(fallback.icon ?? "timer")}</span>${esc(fallback.label)}</button>`
    : ""
}
</div></div>`;
  const close = () => {
    removeEventListener("hashchange", close); // leaving the screen dismisses the card
    el.remove();
  };
  addEventListener("hashchange", close);
  el.querySelector("[data-permission-retry]").onclick = () => {
    close();
    onRetry?.();
  };
  const fb = el.querySelector("[data-permission-fallback]");
  if (fb) {
    fb.onclick = () => {
      close();
      fallback.onClick();
    };
  }
  document.body.append(el);
  el.querySelector("[data-permission-retry]").focus({ preventScroll: true });
  return { close, el };
}
