// Settings: voice coach, language, buddy personality, sounds, vibration, nudges, daily goal; privacy note; reset (Stitch template).
import { $, $$ } from "../ui/html.js";
import { view, syncSelected } from "../ui/tpl.js";
import tpl from "../templates/settings.tpl?raw";
import * as store from "../store.js";
import { DEFAULT_CALL_TIME, DEFAULT_QUIET, INTENSITIES, setBuddyNotification, subscribeCall, syncSubscription, testCall, unsubscribeCall } from "../notify.js";
import { syncPushState } from "../push-state.js";
import { toast } from "../ui/shell.js";
import { mountHealthRow } from "../health/ui.js";
import { clearKey, getKey, looksLikeKey, setKey } from "../openai-key.js";

const GOALS = [2, 5, 10];
const TONES = ["chill", "strict", "manglish"];

// Android Chrome needs the site installed (or at least notification permission) for reliable pushes;
// iPhone only gets Web Push for installed web apps (16.4+) and cannot keep a notification pinned.
let installEvent = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
});
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function mountInstallHint(box, app) {
  if (!box || isStandalone()) return;
  const text = $("[data-install-text]", app);
  const btn = $("[data-install-btn]", app);
  box.classList.remove("hidden");
  if (isIos()) {
    text.textContent =
      "On iPhone: tap Share, then Add to Home Screen, and open FitBuddy from there. iPhone only allows push for installed apps and cannot keep a notification pinned, so you get nudges instead of a permanent buddy.";
    return;
  }
  text.textContent = "Installing keeps the buddy notification reliable on Android. Chrome menu, then Install app (or Add to Home screen).";
  const show = () => {
    if (!installEvent) return;
    btn.classList.remove("hidden");
    btn.onclick = async () => {
      installEvent.prompt();
      await installEvent.userChoice.catch(() => {});
      installEvent = null;
      box.classList.add("hidden");
    };
  };
  show();
  window.addEventListener("beforeinstallprompt", () => setTimeout(show, 0), { once: true });
}

/** Public-link passcode for guests (judges). The server only answers on the laptop itself. */
async function mountShareCard(box) {
  if (!box) return;
  const info = await fetch("/api/share").then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!info?.pin || !box.isConnected) return;
  box.querySelector("[data-share-pin]").textContent = info.pin;
  if (info.url) {
    const url = box.querySelector("[data-share-url]");
    url.textContent = info.url;
    url.classList.remove("hidden");
  }
  box.classList.remove("hidden");
}

/** Bring-your-own OpenAI key: saved in this browser only, checked against /api/key/check before saving. */
function mountKeyCard(box) {
  if (!box) return;
  const input = box.querySelector("[data-key-input]");
  const status = box.querySelector("[data-key-status]");
  const mask = (k) => (k ? `Saved: sk-...${k.slice(-4)}` : "Not set");
  status.textContent = mask(getKey());
  fetch("/api/health")
    .then((r) => r.json())
    .then((j) => j.serverKey && box.querySelector("[data-key-server]")?.classList.remove("hidden"))
    .catch(() => {});
  box.querySelector("[data-key-save]").onclick = async () => {
    const key = input.value.trim();
    if (!looksLikeKey(key)) return toast("That doesn't look like an OpenAI key", { iconName: "key_off", sub: 'It starts with "sk-"' });
    status.textContent = "Checking...";
    const r = await fetch("/api/key/check", { headers: { "X-OpenAI-Key": key }, cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, json: await res.json().catch(() => ({})) }))
      .catch(() => null);
    if (!r) {
      status.textContent = mask(getKey());
      return toast("Could not reach the server to check the key", { iconName: "wifi_off" });
    }
    if (!r.ok || r.json.ok === false) {
      status.textContent = mask(getKey());
      return toast("OpenAI did not accept that key", { iconName: "key_off", sub: r.json.error ?? "" });
    }
    setKey(key);
    input.value = "";
    status.textContent = mask(key);
    toast("Key saved. Buddy's AI is on!", { iconName: "key" });
  };
  box.querySelector("[data-key-remove]").onclick = () => {
    clearKey();
    input.value = "";
    status.textContent = mask("");
    toast("Key removed from this browser", { iconName: "key_off" });
  };
}

const VOICE_LABELS = {
  kochi: ["Kochi buddy", "Malayali, warm and upbeat"],
  thrissur: ["Thrissur buddy", "Strong Thrissur accent, Malayalam words"],
  kochicity: ["Kochi city buddy", "Fast Kochi Manglish, slangy"],
  chettan: ["Chettan", "Older-brother feel, deeper and slower"],
  meridian: ["Meridian", "North American, friendly"],
  vesper: ["Vesper", "British, calm"],
  stone: ["Stone", "Irish, relaxed"],
  nira: ["Nira", "Hindi accent, feminine"],
};
const ROW_ON = "bg-primary-container border-primary";
const ROW_OFF = "bg-surface-container-lowest border-outline-variant";

/** Buddy voice list with a play button per voice (short cached MP3 from /api/voice/preview). */
async function mountVoicePicker(list, saved, onPick) {
  if (!list) return;
  const opts = await fetch("/api/voice/options").then((r) => r.json()).catch(() => null);
  if (!opts?.voices?.length || !list.isConnected) return;
  let current = opts.voices.includes(saved) ? saved : opts.default;
  let audio = null;
  const rows = opts.voices.map((v) => {
    const [name, sub] = VOICE_LABELS[v] ?? [v, ""];
    const row = document.createElement("div");
    row.className = "flex items-center gap-2";
    row.innerHTML = `<button type="button" data-voice-pick="${v}" class="flex-1 min-w-0 text-left rounded-xl border-2 border-b-4 px-3 py-2 transition-all duration-150 active:translate-y-0.5"><span class="block font-body font-bold text-sm text-on-surface">${name}</span><span class="block font-label text-xs text-on-surface-variant">${sub}</span></button><button type="button" data-voice-play="${v}" aria-label="Play ${name}" class="shrink-0 h-11 px-3 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 flex items-center gap-1 font-label font-bold text-xs text-on-surface active:translate-y-0.5 active:border-b-2"><span class="material-symbols-outlined text-xl">play_arrow</span>Play</button>`;
    return row;
  });
  const paint = () => {
    for (const row of rows) {
      const pick = row.querySelector("[data-voice-pick]");
      pick.className = pick.className.replace(ROW_ON, "").replace(ROW_OFF, "").trim() + " " + (pick.dataset.voicePick === current ? ROW_ON : ROW_OFF);
    }
  };
  list.replaceChildren(...rows);
  paint();
  list.onclick = async (e) => {
    const pick = e.target.closest("[data-voice-pick]");
    if (pick) {
      current = pick.dataset.voicePick;
      onPick(current);
      return paint();
    }
    const play = e.target.closest("[data-voice-play]");
    if (!play) return;
    audio?.pause();
    const icon = play.querySelector(".material-symbols-outlined");
    icon.textContent = "hourglass_top";
    try {
      const res = await fetch(`/api/voice/preview?voice=${encodeURIComponent(play.dataset.voicePlay)}`);
      if (!res.ok) throw new Error(String(res.status));
      audio = new Audio(URL.createObjectURL(await res.blob()));
      audio.onended = () => (icon.textContent = "play_arrow");
      await audio.play();
      icon.textContent = "volume_up";
    } catch {
      icon.textContent = "play_arrow";
      toast("Could not play that voice right now", { iconName: "volume_off" });
    }
  };
}

export function render(app) {
  const st = store.get().settings;
  const tone = TONES.includes(st.tone) ? st.tone : "chill";
  const intensity = INTENSITIES.includes(st.pushIntensity) ? st.pushIntensity : "normal";
  view(app, tpl, {
    gentle: intensity === "gentle",
    normal: intensity === "normal",
    coach: intensity === "coach",
    quietStart: st.quietStart || DEFAULT_QUIET.start,
    quietEnd: st.quietEnd || DEFAULT_QUIET.end,
    voice: !!st.voice,
    sound: !!st.sound,
    vibration: !!st.vibration,
    nudges: !!st.nudges,
    buddyNotify: !!st.buddyNotify,
    buddyCall: !!st.buddyCall,
    callTime: st.callTime || DEFAULT_CALL_TIME,
    english: st.language === "english",
    manglish: st.language === "manglish",
    malayalam: st.language === "malayalam",
    chill: tone === "chill",
    strict: tone === "strict",
    toneManglish: tone === "manglish",
    goal: store.get().profile?.dailyMinutes ?? 2,
  });
  const setSettings = (patch) => store.update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  $("[data-back]", app).onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/profile"));

  $$("[data-toggle]", app).forEach((b) => {
    b.onclick = async () => {
      const on = b.dataset.sel !== "true";
      if (b.dataset.toggle === "buddyNotify") {
        const ok = await setBuddyNotification(on);
        const now = on ? ok : false;
        b.dataset.sel = String(now);
        b.setAttribute("aria-checked", String(now));
        syncSelected(b.parentElement);
        if (on && !ok) toast("Allow notifications (and open the https link) to use this", { iconName: "notifications_off" });
        $("[data-push-extra]", app).classList.toggle("opacity-50", !now);
        return;
      }
      if (b.dataset.toggle === "buddyCall") {
        const time = $("[data-call-time]", app).value || DEFAULT_CALL_TIME;
        const ok = on ? await subscribeCall(time) : (await unsubscribeCall(), false);
        b.dataset.sel = String(ok);
        b.setAttribute("aria-checked", String(ok));
        syncSelected(b.parentElement);
        setSettings({ buddyCall: ok, callTime: time });
        if (on && !ok) toast("Allow notifications (and use the https link) for buddy calls", { iconName: "notifications_off" });
        return;
      }
      b.dataset.sel = String(on);
      b.setAttribute("aria-checked", String(on));
      syncSelected(b.parentElement);
      setSettings({ [b.dataset.toggle]: on });
    };
  });

  // Push intensity + quiet hours: saved locally and sent to the server right away.
  const pushPrefsChanged = async () => {
    await syncSubscription();
    syncPushState({ force: true });
  };
  const levels = $$("[data-push-intensity]", app);
  levels.forEach((b) => {
    b.onclick = () => {
      for (const l of levels) l.dataset.sel = String(l === b);
      syncSelected(b.parentElement);
      setSettings({ pushIntensity: b.dataset.pushIntensity });
      pushPrefsChanged();
    };
  });
  for (const [sel, key, fallback] of [
    ["[data-quiet-start]", "quietStart", DEFAULT_QUIET.start],
    ["[data-quiet-end]", "quietEnd", DEFAULT_QUIET.end],
  ]) {
    const input = $(sel, app);
    input.onchange = () => {
      setSettings({ [key]: input.value || fallback });
      pushPrefsChanged();
    };
  }
  $("[data-push-extra]", app).classList.toggle("opacity-50", !st.buddyNotify);
  mountInstallHint($("[data-install-hint]", app), app);

  const timeInput = $("[data-call-time]", app);
  timeInput.onchange = async () => {
    const time = timeInput.value || DEFAULT_CALL_TIME;
    setSettings({ callTime: time });
    if (store.get().settings?.buddyCall) await subscribeCall(time);
  };
  $("[data-call-test]", app).onclick = async () => {
    if (!store.get().settings?.buddyCall) return toast("Turn on Buddy call first", { iconName: "call" });
    const ok = await testCall();
    toast(ok ? "Ringing in 5 seconds..." : "Could not reach the server", { iconName: "call" });
  };

  const langs = $$("[data-lang]", app);
  langs.forEach((b) => {
    b.onclick = () => {
      for (const l of langs) l.dataset.sel = String(l === b);
      syncSelected(b.parentElement);
      setSettings({ language: b.dataset.lang });
    };
  });

  const tones = $$("[data-tone]", app);
  tones.forEach((b) => {
    b.onclick = () => {
      for (const t of tones) t.dataset.sel = String(t === b);
      syncSelected(b.parentElement);
      setSettings({ tone: b.dataset.tone });
    };
  });

  mountVoicePicker($("[data-voice-list]", app), st.buddyVoice, (v) => setSettings({ buddyVoice: v }));

  const goalBtn = $("[data-goal]", app);
  goalBtn.onclick = () => {
    const cur = store.get().profile?.dailyMinutes ?? 2;
    const next = GOALS[(GOALS.indexOf(cur) + 1) % GOALS.length];
    store.update((s) => ({ ...s, profile: { ...s.profile, dailyMinutes: next } }));
    goalBtn.querySelector("[data-goal-pill]").textContent = `${next} min`;
  };

  mountHealthRow($("[data-health-row]", app));
  mountShareCard($("[data-share-card]", app));
  mountKeyCard($("[data-key-card]", app));

  $("[data-reset]", app).onclick = () => {
    if (confirm("Reset your buddy, XP and logs on this device?")) {
      store.reset();
      location.hash = "#/onboarding";
    }
  };
}
