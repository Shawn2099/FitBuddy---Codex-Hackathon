// Meal snap: photo -> /api/ai/meal (OpenAI vision) -> result card -> log it (meals list + quick-log counters).
import { $, html, mount } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { tabBar, toast } from "../ui/shell.js";
import tpl from "../templates/snap.tpl?raw";
import * as store from "../store.js";
import { openCamera, stopCamera } from "../camera.js";
import { postAi } from "../ai/api.js";
import { fileToJpeg, thumbOf, toJpeg } from "../ai/image.js";
import { logItemFor } from "../ai/meal.js";
import { addMeal, todayMeals, totalKcal } from "../state/meals.js";

const KIND_ICON = { meal: "restaurant", snack: "cookie", drink: "local_cafe" };

const resultCard = (m) => html`
  <section class="pop-in bg-surface-container-lowest rounded-xl border-2 border-primary-container border-b-4 p-4 flex flex-col gap-3">
    <div class="flex items-start gap-3">
      <div class="w-12 h-12 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-[28px]" style="font-variation-settings: 'FILL' 1;">${KIND_ICON[m.kind] ?? "restaurant"}</span>
      </div>
      <div class="min-w-0 flex-1">
        <p class="font-title-md text-title-md text-on-surface">${m.verdict}</p>
        <div class="flex gap-2 flex-wrap mt-2">
          <span class="px-3 py-1 rounded-full bg-tertiary-fixed border-2 border-tertiary-container text-on-tertiary-fixed font-label-lg text-label-lg">${m.total_kcal} kcal</span>
          <span class="px-3 py-1 rounded-full bg-secondary-fixed border-2 border-secondary-container text-on-secondary-fixed font-label-lg text-label-lg">${m.protein_g} g protein</span>
          <span class="px-3 py-1 rounded-full bg-surface-container border-2 border-surface-variant text-on-surface-variant font-label-lg text-label-lg" aria-label="Healthy score ${m.healthy_score} of 5">${"★".repeat(m.healthy_score)}${"☆".repeat(5 - m.healthy_score)}</span>
        </div>
      </div>
    </div>
    ${m.items.length
      ? html`<ul class="divide-y divide-surface-variant">${m.items.map(
          (i) => html`<li class="py-2 flex items-baseline justify-between gap-3"><span><span class="font-label-lg text-label-lg text-on-surface">${i.name}</span><span class="block font-body-md text-body-md text-on-surface-variant">${i.portion}</span></span><span class="font-label-md text-label-md text-on-surface-variant whitespace-nowrap">${i.kcal} kcal · ${i.protein_g} g</span></li>`,
        )}</ul>`
      : ""}
    ${m.items.length
      ? html`<button class="h-14 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg uppercase tracking-wider border-b-4 border-primary active:translate-y-1 active:border-b-0 transition-all duration-150 flex items-center justify-center gap-2" data-log="" type="button"><span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">add_circle</span>Log it</button>`
      : ""}
  </section>`;

const errorCard = (message) => html`
  <section class="bg-error-container rounded-xl border-2 border-error border-b-4 p-4 flex flex-col gap-3" role="alert">
    <p class="font-body-md text-body-md text-on-error-container">${message}</p>
    <button class="h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2" data-retry="" type="button"><span class="material-symbols-outlined text-[20px]">refresh</span>Try again</button>
  </section>`;

export async function render(app) {
  view(app, tpl, { tabbar: tabBar("buddy") });
  const video = $("[data-video]", app);
  const preview = $("[data-preview]", app);
  const busy = $("[data-busy]", app);
  const camMsg = $("[data-cam-msg]", app);
  const result = $("[data-result]", app);
  const file = $("[data-file]", app);
  const shutter = $("[data-shutter]", app);
  const label = $("[data-shutter-label]", app);
  let stream = null;
  let hasCam = false;
  let photo = null; // JPEG data URL of the current snap
  let meal = null;
  let gone = false;

  const show = (el, on) => el.classList.toggle("hidden", !on);

  function listMeals() {
    const meals = todayMeals();
    $("[data-meals-total]", app).textContent = meals.length ? `${totalKcal(meals)} kcal` : "";
    const list = $("[data-meals]", app);
    if (!meals.length) {
      list.innerHTML = `<p class="font-body-md text-body-md text-on-surface-variant bg-surface-container-lowest rounded-xl border-2 border-dashed border-surface-variant p-4 text-center">Nothing logged yet. Snap your next chai or porotta!</p>`;
      return;
    }
    mount(
      list,
      html`${[...meals].reverse().map(
        (m) => html`<div class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-2.5 flex items-center gap-3">
          ${m.photoThumb ? html`<img alt="" class="w-14 h-14 rounded-lg object-cover shrink-0" src="${m.photoThumb}"/>` : html`<div class="w-14 h-14 rounded-lg bg-surface-container shrink-0"></div>`}
          <div class="min-w-0 flex-1"><div class="font-label-lg text-label-lg text-on-surface truncate">${(m.items ?? []).map((i) => i.name).join(", ") || "Meal"}</div>
          <div class="font-body-md text-body-md text-on-surface-variant">${new Date(m.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · ${m.total_kcal} kcal · ${m.protein_g} g protein</div></div></div>`,
      )}`,
    );
  }

  function reset() {
    photo = null;
    meal = null;
    result.innerHTML = "";
    show(preview, false);
    show(busy, false);
    show(video, hasCam);
    show(camMsg, !hasCam);
    label.textContent = hasCam ? "Snap it" : "Pick photo";
  }

  async function analyse(dataUrl) {
    photo = dataUrl;
    meal = null;
    preview.src = dataUrl;
    show(preview, true);
    show(busy, true);
    shutter.disabled = true;
    result.innerHTML = "";
    try {
      meal = await postAi("meal", { image: dataUrl }, 45000);
      if (gone) return;
      mount(result, resultCard(meal));
      result.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch (err) {
      if (gone) return;
      mount(result, errorCard(err.message));
      result.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } finally {
      show(busy, false);
      shutter.disabled = false;
      label.textContent = "Snap again";
    }
  }

  result.addEventListener("click", async (e) => {
    if (e.target.closest("[data-retry]")) {
      if (photo) analyse(photo);
      else file.click();
      return;
    }
    const btn = e.target.closest("[data-log]");
    if (!btn || !meal) return;
    btn.disabled = true;
    const photoThumb = await thumbOf(photo).catch(() => "");
    addMeal({ items: meal.items, total_kcal: meal.total_kcal, protein_g: meal.protein_g, kind: meal.kind, verdict: meal.verdict, photoThumb });
    const item = logItemFor(meal);
    const r = item ? store.logItem(item) : null;
    toast("Logged!", { iconName: "restaurant", sub: r?.reply ?? meal.verdict });
    listMeals();
    reset();
  });

  shutter.onclick = () => {
    if (!hasCam) return file.click();
    if (!video.videoWidth) return;
    analyse(toJpeg(video));
  };
  file.onchange = async () => {
    const f = file.files?.[0];
    file.value = "";
    if (!f) return;
    try {
      analyse(await fileToJpeg(f));
    } catch {
      mount(result, errorCard("Couldn't read that photo. Try another one."));
    }
  };
  for (const b of app.querySelectorAll("[data-close]")) b.onclick = () => (location.hash = "#/today");

  listMeals();
  reset();
  try {
    const s = await openCamera(video, "environment");
    if (gone || !video.isConnected) stopCamera(s);
    else {
      stream = s;
      hasCam = true;
      reset();
    }
  } catch {
    hasCam = false;
    reset();
  }
  return () => {
    gone = true;
    stopCamera(stream);
  };
}
