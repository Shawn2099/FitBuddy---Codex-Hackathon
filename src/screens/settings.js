// Settings: voice coach, language, sounds, vibration, nudges, daily goal; privacy note; reset (Stitch template).
import { $, $$ } from "../ui/html.js";
import { view, syncSelected } from "../ui/tpl.js";
import tpl from "../templates/settings.tpl?raw";
import * as store from "../store.js";
import { setBuddyNotification } from "../notify.js";
import { toast } from "../ui/shell.js";

const GOALS = [2, 5, 10];

export function render(app) {
  const st = store.get().settings;
  view(app, tpl, {
    voice: !!st.voice,
    sound: !!st.sound,
    vibration: !!st.vibration,
    nudges: !!st.nudges,
    buddyNotify: !!st.buddyNotify,
    english: st.language === "english",
    manglish: st.language === "manglish",
    malayalam: st.language === "malayalam",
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
      b.dataset.sel = String(on);
      b.setAttribute("aria-checked", String(on));
      syncSelected(b.parentElement);
      setSettings({ [b.dataset.toggle]: on });
    };
  });

  const langs = $$("[data-lang]", app);
  langs.forEach((b) => {
    b.onclick = () => {
      for (const l of langs) l.dataset.sel = String(l === b);
      syncSelected(b.parentElement);
      setSettings({ language: b.dataset.lang });
    };
  });

  const goalBtn = $("[data-goal]", app);
  goalBtn.onclick = () => {
    const cur = store.get().profile?.dailyMinutes ?? 2;
    const next = GOALS[(GOALS.indexOf(cur) + 1) % GOALS.length];
    store.update((s) => ({ ...s, profile: { ...s.profile, dailyMinutes: next } }));
    goalBtn.querySelector("[data-goal-pill]").textContent = `${next} min`;
  };

  $("[data-reset]", app).onclick = () => {
    if (confirm("Reset your buddy, XP and logs on this device?")) {
      store.reset();
      location.hash = "#/onboarding";
    }
  };
}
