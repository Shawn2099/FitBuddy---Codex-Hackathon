// Settings: voice coach, language, buddy personality, sounds, vibration, nudges, daily goal; privacy note; reset (Stitch template).
import { $, $$ } from "../ui/html.js";
import { view, syncSelected } from "../ui/tpl.js";
import tpl from "../templates/settings.tpl?raw";
import * as store from "../store.js";
import { DEFAULT_CALL_TIME, setBuddyNotification, subscribeCall, testCall, unsubscribeCall } from "../notify.js";
import { toast } from "../ui/shell.js";
import { mountHealthRow } from "../health/ui.js";

const GOALS = [2, 5, 10];
const TONES = ["chill", "strict", "manglish"];

export function render(app) {
  const st = store.get().settings;
  const tone = TONES.includes(st.tone) ? st.tone : "chill";
  view(app, tpl, {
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

  const goalBtn = $("[data-goal]", app);
  goalBtn.onclick = () => {
    const cur = store.get().profile?.dailyMinutes ?? 2;
    const next = GOALS[(GOALS.indexOf(cur) + 1) % GOALS.length];
    store.update((s) => ({ ...s, profile: { ...s.profile, dailyMinutes: next } }));
    goalBtn.querySelector("[data-goal-pill]").textContent = `${next} min`;
  };

  mountHealthRow($("[data-health-row]", app));

  $("[data-reset]", app).onclick = () => {
    if (confirm("Reset your buddy, XP and logs on this device?")) {
      store.reset();
      location.hash = "#/onboarding";
    }
  };
}
