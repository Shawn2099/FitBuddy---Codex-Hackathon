// Games coach: pick a sport, add a ~30 s video, get coaching from OpenAI based on frames + joint angles.
import { $, esc, str } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyHtml } from "../ui/buddy.js";
import { tabBar, toast } from "../ui/shell.js";
import tpl from "../templates/coach.tpl?raw";
import { postAi } from "../ai/api.js";
import { MAX_VIDEO_S, extractFrames, formatClock, loadVideo } from "../ai/video.js";

export const GAMES = [
  { id: "football", label: "Turf football", icon: "sports_soccer" },
  { id: "cricket", label: "Cricket", icon: "sports_cricket" },
  { id: "badminton", label: "Badminton", icon: "sports_tennis" },
  { id: "volleyball", label: "Volleyball", icon: "sports_volleyball" },
  { id: "basketball", label: "Basketball", icon: "sports_basketball" },
  { id: "tabletennis", label: "Table tennis", icon: "sports_baseball" },
  { id: "kabaddi", label: "Kabaddi", icon: "sports_kabaddi" },
  { id: "swimming", label: "Swimming", icon: "pool" },
  { id: "running", label: "Running", icon: "directions_run" },
  { id: "other", label: "Other", icon: "edit" },
];

const TIPS = [
  "Tip: film from the side or front, whole body in the shot.",
  "Buddy is checking your knees and elbows...",
  "Tip: good light beats a fancy phone.",
  "Looking for the one fix that helps most...",
  "Tip: a short drill daily beats one long Sunday.",
  "Almost there, machane. Coaches need a minute too.",
];

const HISTORY_KEY = "fitbuddy:coach-history";
export function loadHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
}
function saveHistory(entry) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...loadHistory()].slice(0, 20)));
}

/** Seconds for the drill timer, read from text like "3 sets of 10" (default 2 min) or "5 minutes". */
export function drillSeconds(text) {
  const m = String(text ?? "").match(/(\d+)\s*(min|sec|s\b)/i);
  if (!m) return 120;
  const n = Number(m[1]);
  return Math.min(1800, Math.max(10, /^m/i.test(m[2]) ? n * 60 : n));
}

const chipClass = (on) =>
  `rounded-xl border-2 border-b-4 p-2 flex flex-col items-center justify-center gap-1 min-h-[76px] font-label-md text-label-md text-center active:translate-y-0.5 active:border-b-2 transition-all duration-150 ${
    on ? "bg-primary-container border-primary text-on-primary" : "bg-surface-container-lowest border-outline-variant text-on-surface-variant"
  }`;
const btnPrimary =
  "h-12 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg border-b-4 border-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-0 transition-all duration-150 disabled:opacity-50";
const btnGhost =
  "h-12 rounded-xl bg-surface-container-lowest border-2 border-outline-variant border-b-4 font-label-lg text-label-lg text-primary flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all duration-150";
const card = "bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-4 flex flex-col gap-2";

export function resultHtml(r, frames = []) {
  const strengths = r.strengths.length
    ? `<section class="rounded-xl border-2 border-primary-container border-b-4 bg-primary-fixed/40 p-4 flex flex-col gap-2">
        <h3 class="font-label-lg text-label-lg text-primary uppercase tracking-wider">What you do well</h3>
        ${r.strengths.map((s) => `<div class="flex gap-2"><span class="material-symbols-outlined text-primary text-[22px]" style="font-variation-settings: 'FILL' 1;">check_circle</span><p><b>${esc(s.title)}.</b> ${esc(s.detail)}</p></div>`).join("")}
      </section>`
    : "";
  const fixes = r.fixes
    .map((f, i) => {
      const fr = frames[f.frame_index];
      return `<article class="${card}" data-fix="">
        <div class="flex items-center gap-2"><span class="w-7 h-7 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center font-label-lg text-label-lg shrink-0">${i + 1}</span><h4 class="font-title-md text-title-md">${esc(f.title)}</h4></div>
        ${fr ? `<div class="relative rounded-lg overflow-hidden border-2 border-surface-variant"><img alt="Frame at ${esc(formatClock(f.timestamp_s))}" class="w-full block max-h-64 object-cover" data-fix-img="" src="${esc(fr.image)}"/><span class="absolute left-2 bottom-2 px-2 py-0.5 rounded-full bg-on-surface/75 text-white font-label-md text-label-md">at ${esc(formatClock(f.timestamp_s))}</span></div>` : `<p class="font-label-md text-label-md text-on-surface-variant">at ${esc(formatClock(f.timestamp_s))}</p>`}
        <p><span class="font-label-lg text-label-lg text-on-surface-variant">We saw: </span>${esc(f.what_we_saw)}</p>
        <p class="bg-tertiary-fixed text-on-tertiary-fixed rounded-lg px-3 py-2"><b>Fix: </b>${esc(f.how_to_fix)}</p>
      </article>`;
    })
    .join("");
  const d = r.drill;
  return `
    <section class="bg-surface-container-lowest rounded-xl border-2 border-primary-container border-b-4 p-4 flex flex-col gap-2" data-summary="">
      <div class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">${esc(r.game)} · looks ${esc(r.level_guess)}</div>
      <p class="font-title-md text-title-md text-on-surface">${esc(r.summary)}</p>
    </section>
    ${strengths}
    <h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">3 things to fix</h3>
    ${fixes}
    <section class="${card}" data-drill="">
      <h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Your drill</h3>
      <h4 class="font-title-md text-title-md">${esc(d.name)}</h4>
      <ol class="list-decimal pl-5 flex flex-col gap-1">${d.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      <p class="font-label-lg text-label-lg text-primary">${esc(d.reps_or_time)}</p>
      <p class="hidden font-headline-sm text-headline-sm text-center text-primary" data-timer="" aria-live="off"></p>
      <div class="grid grid-cols-2 gap-3">
        <button class="${btnPrimary}" data-drill-start="" type="button"><span class="material-symbols-outlined text-[20px]">timer</span><span data-drill-label="">Start drill timer</span></button>
        <button class="${btnGhost}" data-save="" type="button"><span class="material-symbols-outlined text-[20px]">bookmark_add</span><span data-save-label="">Save to my plan</span></button>
      </div>
    </section>
    ${r.safety_note ? `<p class="rounded-lg bg-error-container text-on-error-container px-3 py-2 flex gap-2"><span class="material-symbols-outlined text-[20px]">health_and_safety</span>${esc(r.safety_note)}</p>` : ""}
    <button class="${btnGhost}" data-again="" type="button"><span class="material-symbols-outlined text-[20px]">replay</span>Analyse another video</button>`;
}

export async function render(app) {
  view(app, tpl, { tabbar: tabBar("buddy") });
  const q = (s) => $(s, app);
  let alive = true;
  let game = null;
  let file = null;
  let busy = false;
  let previewUrl = null;
  let tipTimer = null;
  let drillTimer = null;
  let frames = [];
  let result = null;

  const show = (sel, on) => q(sel).classList.toggle("hidden", !on);
  const showError = (msg) => {
    const el = q("[data-error]");
    el.textContent = msg ?? "";
    el.classList.toggle("hidden", !msg);
  };
  const gameName = () => (game === "other" ? q("[data-other]").value.trim() : (GAMES.find((g) => g.id === game)?.label ?? ""));
  const sync = () => {
    q("[data-analyse]").disabled = busy || !gameName() || !file;
    q("[data-analyse-label]").textContent = !gameName() ? "Pick a game first" : !file ? "Add a video first" : "Coach me";
  };

  const chips = q("[data-games]");
  function paintChips() {
    chips.innerHTML = GAMES.map(
      (g) =>
        `<button class="${chipClass(g.id === game)}" data-game="${g.id}" aria-pressed="${g.id === game}" type="button"><span class="material-symbols-outlined text-[28px]">${g.icon}</span>${esc(g.label)}</button>`,
    ).join("");
    for (const b of chips.querySelectorAll("[data-game]")) {
      b.onclick = () => {
        game = b.dataset.game;
        show("[data-other]", game === "other");
        paintChips();
        sync();
        if (game === "other") q("[data-other]").focus();
      };
    }
  }

  function paintHistory() {
    const h = loadHistory().slice(0, 5);
    show("[data-history-wrap]", h.length > 0);
    q("[data-history]").innerHTML = h
      .map(
        (e) =>
          `<div class="${card}" data-history-item=""><div class="font-label-md text-label-md text-on-surface-variant">${esc(e.game)} · ${esc(new Date(e.at).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}</div><p>${esc(e.summary)}</p><p class="font-label-lg text-label-lg text-primary">Drill: ${esc(e.drill?.name ?? "")}</p></div>`,
      )
      .join("");
  }

  function setPreview(f) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = f ? URL.createObjectURL(f) : null;
    const v = q("[data-preview]");
    if (previewUrl) v.src = previewUrl;
    else v.removeAttribute("src");
    show("[data-preview-wrap]", Boolean(f));
  }

  const panels = (name) => {
    show("[data-pick]", name === "pick");
    show("[data-busy]", name === "busy");
    show("[data-result]", name === "result");
    window.scrollTo(0, 0);
  };

  q("[data-file]").onchange = async (e) => {
    const f = e.target.files?.[0];
    showError(null);
    file = null;
    setPreview(null);
    if (f) {
      try {
        const { video, url } = await loadVideo(f);
        const d = video.duration;
        URL.revokeObjectURL(url);
        if (!alive) return;
        if (!Number.isFinite(d) || d < 2) throw new Error("That clip is too short. Film at least a few seconds of your game.");
        if (d > MAX_VIDEO_S + 0.5) throw new Error(`That video is ${Math.round(d)} s long. Please pick one under ${MAX_VIDEO_S} s. We only watch the first 30.`);
        file = f;
        setPreview(f);
        q("[data-file-label]").textContent = "Change video";
      } catch (err) {
        showError(err.message);
        q("[data-file-label]").textContent = "Record or pick a video";
      }
    }
    sync();
  };
  q("[data-other]").oninput = sync;

  async function analyse() {
    if (busy || !file || !gameName()) return;
    busy = true;
    showError(null);
    sync();
    panels("busy");
    q("[data-buddy-slot]").innerHTML = str(buddyHtml({ size: 96, idle: true }));
    const bar = q("[data-bar]");
    const title = q("[data-busy-title]");
    bar.style.width = "3%";
    let tip = 0;
    q("[data-tip]").textContent = TIPS[0];
    tipTimer = setInterval(() => {
      tip = (tip + 1) % TIPS.length;
      q("[data-tip]").textContent = TIPS[tip];
    }, 4000);
    try {
      const { video, url } = await loadVideo(file);
      try {
        title.textContent = "Watching your game...";
        frames = await extractFrames(video, {
          getPose: async () => (await import("../pose/estimator.js")).getPoseEstimator(),
          onProgress: (done, total) => {
            title.textContent = `Watching your game... ${done}/${total}`;
            bar.style.width = `${Math.round((done / total) * 70)}%`;
          },
        });
      } finally {
        URL.revokeObjectURL(url);
      }
      if (!alive) return;
      const seen = frames.filter((f) => f.person).length;
      if (frames.length && seen === 0 && frames.every((f) => !/not measured/.test(f.summary))) {
        throw new Error("We could not see a person in the video. Film again with your whole body in the shot, in good light.");
      }
      title.textContent = "Coach is thinking...";
      bar.style.width = "85%";
      result = await postAi("coach", { game: gameName(), goal: q("[data-goal]").value.trim() || undefined, frames: frames.map(({ t, image, summary }) => ({ t, image, summary })) }, 100000);
      if (!alive) return;
      bar.style.width = "100%";
      showResult();
    } catch (err) {
      if (!alive) return;
      panels("pick");
      showError(err.message);
    } finally {
      clearInterval(tipTimer);
      busy = false;
      if (alive) sync();
    }
  }

  function showResult() {
    const box = q("[data-result]");
    box.innerHTML = resultHtml(result, frames);
    panels("result");
    const save = box.querySelector("[data-save]");
    save.onclick = () => {
      saveHistory({ at: Date.now(), game: result.game, summary: result.summary, fixes: result.fixes.map((f) => f.title), drill: result.drill });
      save.disabled = true;
      box.querySelector("[data-save-label]").textContent = "Saved";
      toast("Saved to your plan", { iconName: "bookmark_added" });
      paintHistory();
    };
    const timerEl = box.querySelector("[data-timer]");
    const startBtn = box.querySelector("[data-drill-start]");
    startBtn.onclick = () => {
      clearInterval(drillTimer);
      let left = drillSeconds(result.drill.reps_or_time);
      timerEl.classList.remove("hidden");
      const tick = () => {
        timerEl.textContent = left > 0 ? formatClock(left) : "Done, kidu!";
        if (left-- <= 0) clearInterval(drillTimer);
      };
      tick();
      drillTimer = setInterval(tick, 1000);
    };
    box.querySelector("[data-again]").onclick = () => {
      clearInterval(drillTimer);
      file = null;
      result = null;
      frames = [];
      setPreview(null);
      q("[data-file]").value = "";
      q("[data-file-label]").textContent = "Record or pick a video";
      sync();
      panels("pick");
    };
  }

  q("[data-analyse]").onclick = analyse;
  for (const b of app.querySelectorAll("[data-close]")) b.onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/buddy"));
  paintChips();
  paintHistory();
  sync();

  return () => {
    alive = false;
    clearInterval(tipTimer);
    clearInterval(drillTimer);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  };
}
