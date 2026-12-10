// Settings: voice coach, language, sounds, vibration, nudges; privacy note; reset.
import { html, icon, mount, $, $$ } from "../ui/html.js";
import * as store from "../store.js";

const TOGGLES = [
  ["voice", "Voice coach", "record_voice_over"],
  ["sound", "Sounds (chenda beat)", "music_note"],
  ["vibration", "Vibration", "vibration"],
  ["nudges", "Move nudges", "notifications_active", "After 50 min sitting: 1-min desk snack?"],
];

export function render(app) {
  function draw() {
    const st = store.get().settings;
    mount(
      app,
      html`<main class="screen pb-10">
        <header class="mb-4 flex items-center gap-3">
          <a href="#/profile" class="grid size-11 place-items-center rounded-full border-2 border-line bg-white" aria-label="Back">${icon("arrow_back")}</a>
          <h1 class="text-2xl font-extrabold">Settings</h1>
        </header>
        <section class="card divide-y-2 divide-line">
          ${TOGGLES.map(
            ([key, label, ic, sub]) => html`<label class="flex items-center gap-3 p-4">
              ${icon(ic, "rounded-xl bg-teal-soft p-2 text-teal-deep")}
              <span class="flex-1 font-semibold">${label}${sub ? html`<br /><span class="text-xs font-normal text-muted">${sub}</span>` : ""}</span>
              <input type="checkbox" role="switch" class="size-6 accent-[#0fb5a3]" data-toggle="${key}" ${st[key] ? "checked" : ""} />
            </label>`,
          )}
          <div class="p-4">
            <p class="flex items-center gap-3 font-semibold">${icon("translate", "rounded-xl bg-marigold-soft p-2 text-marigold-dark")} Coach language</p>
            <div class="mt-3 grid grid-cols-3 gap-2">
              ${[
                ["english", "English"],
                ["manglish", "Manglish"],
                ["malayalam", "Malayalam"],
              ].map(([id, label]) => html`<button class="choice justify-center py-2 text-sm" data-lang="${id}" aria-pressed="${st.language === id}">${label}</button>`)}
            </div>
          </div>
        </section>
        <section class="card mt-4 flex items-center gap-3 p-4">
          ${icon("lock", "rounded-xl bg-teal-soft p-2 text-teal-deep")}
          <p class="text-sm font-semibold">Video and selfies stay on your device. The voice coach only gets short text like "rep 7 of 10".</p>
        </section>
        <button class="mt-8 w-full font-semibold text-heart" data-reset>Reset buddy</button>
      </main>`,
    );
    $$("[data-toggle]", app).forEach(
      (el) =>
        (el.onchange = () =>
          store.update((s) => ({ ...s, settings: { ...s.settings, [el.dataset.toggle]: el.checked } }))),
    );
    $$("[data-lang]", app).forEach(
      (b) =>
        (b.onclick = () => {
          store.update((s) => ({ ...s, settings: { ...s.settings, language: b.dataset.lang } }));
          draw();
        }),
    );
    $("[data-reset]", app).onclick = () => {
      if (confirm("Reset your buddy, XP and logs on this device?")) {
        store.reset();
        location.hash = "#/onboarding";
      }
    };
  }
  draw();
}
