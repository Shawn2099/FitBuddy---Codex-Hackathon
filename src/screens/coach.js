// Games coach: pick a sport, add a ~30 s video, get coaching from OpenAI based on frames + joint angles.
import { $, esc, str } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyHtml } from "../ui/buddy.js";
import { tabBar, toast } from "../ui/shell.js";
import tpl from "../templates/coach.tpl?raw";
import { postAi } from "../ai/api.js";
import { MAX_VIDEO_S, extractFrames, formatClock, loadVideo } from "../ai/video.js";
import * as store from "../store.js";
import { addSession, compareMetrics, loadSessions, metricsFromFrames, previousFor, previousPayload, progressByGame, saveSessions } from "../state/coachProgress.js";
import { buildPlan, dayNumber, loadPlan, markDone, savePlan } from "../state/coachPlan.js";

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
        ${fr ? `<button class="${btnGhost}" data-ref-btn="${i}" type="button"><span class="material-symbols-outlined text-[20px]">compare</span><span data-ref-label="">Show me good form</span></button><div class="hidden" data-ref-box="${i}"></div>` : ""}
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

// ---- progress over time: "Since last time" card and the per-game list
const VERDICT_STYLE = {
  better: ["trending_up", "text-primary"],
  worse: ["trending_down", "text-error"],
  same: ["trending_flat", "text-on-surface-variant"],
  changed: ["swap_horiz", "text-on-surface-variant"],
};
export function sinceHtml(rows, note) {
  if (!rows.length && !note) return "";
  return `<section class="rounded-xl border-2 border-primary-container border-b-4 bg-surface-container-lowest p-4 flex flex-col gap-2" data-since="">
    <h3 class="font-label-lg text-label-lg text-primary uppercase tracking-wider">Since last time</h3>
    ${rows.map((r) => `<div class="flex items-center gap-2" data-since-row=""><span class="material-symbols-outlined text-[22px] ${VERDICT_STYLE[r.verdict][1]}">${VERDICT_STYLE[r.verdict][0]}</span><span>${esc(r.text)}</span></div>`).join("")}
    ${note ? `<p class="text-on-surface-variant" data-since-note="">${esc(note)}</p>` : ""}
  </section>`;
}

export function planHtml(plan, todayKey) {
  const now = dayNumber(plan, todayKey);
  return `<section class="${card}" data-plan="">
    <h3 class="font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Your 7-day plan · ${esc(plan.game)}</h3>
    <ol class="flex flex-col gap-2">${plan.days
      .map((d) => {
        const rest = d.kind === "rest";
        const mark = d.doneAt ? "check_circle" : rest ? "bedtime" : "radio_button_unchecked";
        return `<li class="flex items-center gap-3 rounded-lg px-3 py-2 border-2 ${d.day === now ? "border-primary-container bg-primary-fixed/40" : "border-surface-variant"}" data-plan-day="${d.day}"><span class="material-symbols-outlined text-[22px] ${d.doneAt ? "text-primary" : "text-on-surface-variant"}" ${d.doneAt ? `style="font-variation-settings: 'FILL' 1;"` : ""}>${mark}</span><span class="flex-1 min-w-0"><b>Day ${d.day}${d.day === now ? " · today" : ""}</b><br/><span class="text-on-surface-variant">${rest ? "Rest day. Muscles grow today." : `${esc(d.name)} · ${esc(d.focus)}`}</span></span><span class="font-label-md text-label-md text-on-surface-variant shrink-0">${rest ? "rest" : `${d.minutes} min`}</span></li>`;
      })
      .join("")}</ol>
  </section>`;
}

const DONE_XP = 15;

export async function render(app, params = {}) {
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
  let since = [];
  const refCache = new Map();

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

  function paintProgress() {
    const g = progressByGame(loadSessions()).slice(0, 4);
    show("[data-progress-wrap]", g.length > 0);
    q("[data-progress]").innerHTML = g
      .map(
        (e) =>
          `<div class="${card}" data-progress-item=""><div class="font-label-md text-label-md text-on-surface-variant uppercase">${esc(e.game)} · ${e.count} session${e.count === 1 ? "" : "s"}</div>${
            e.rows.length
              ? e.rows.map((r) => `<p>${esc(r.text)}</p>`).join("")
              : `<p class="text-on-surface-variant">Film this game again to see your numbers move.</p>`
          }</div>`,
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
      const metrics = metricsFromFrames(frames);
      const prev = previousFor(loadSessions(), gameName());
      result = await postAi("coach", { game: gameName(), goal: q("[data-goal]").value.trim() || undefined, frames: frames.map(({ t, image, summary }) => ({ t, image, summary })), previous: previousPayload(prev) }, 100000);
      if (!alive) return;
      since = prev ? compareMetrics(prev.metrics, metrics) : [];
      saveSessions(addSession(loadSessions(), { at: Date.now(), game: result.game || gameName(), summary: result.summary, fixes: result.fixes.map((f) => ({ title: f.title, how_to_fix: f.how_to_fix })), metrics }));
      refCache.clear();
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

  // "Show me good form": the user's frame edited with the fix applied, side by side with the original.
  function refPair(box, fr, src) {
    box.innerHTML = `<div class="grid grid-cols-2 gap-2" data-ref-pair=""><figure class="flex flex-col gap-1"><img alt="You" class="w-full rounded-lg border-2 border-surface-variant aspect-square object-cover" src="${esc(fr.image)}"/><figcaption class="text-center font-label-lg text-label-lg text-on-surface-variant">You</figcaption></figure><figure class="flex flex-col gap-1"><img alt="Better form" class="w-full rounded-lg border-2 border-primary-container aspect-square object-cover" data-ref-img="" src="${esc(src)}"/><figcaption class="text-center font-label-lg text-label-lg text-primary">Better</figcaption></figure></div><p class="font-label-md text-label-md text-on-surface-variant text-center mt-1">An AI picture of the fix, not you. Use it as a guide.</p>`;
    box.classList.remove("hidden");
  }
  function wireReference(box) {
    for (const btn of box.querySelectorAll("[data-ref-btn]")) {
      const i = Number(btn.dataset.refBtn);
      const f = result.fixes[i];
      const fr = frames[f.frame_index];
      const out = box.querySelector(`[data-ref-box="${i}"]`);
      const label = btn.querySelector("[data-ref-label]");
      btn.onclick = async () => {
        if (refCache.has(i)) {
          refPair(out, fr, refCache.get(i));
          return;
        }
        btn.disabled = true;
        label.textContent = "Drawing it... up to a minute";
        try {
          const r = await postAi("coach/reference", { image: fr.image, how_to_fix: f.how_to_fix }, 130000);
          if (!alive) return;
          refCache.set(i, r.image);
          refPair(out, fr, r.image);
          label.textContent = "Show again";
        } catch (err) {
          if (!alive) return;
          label.textContent = "Show me good form";
          toast(err.message, { iconName: "error" });
        } finally {
          btn.disabled = false;
        }
      };
    }
  }

  // "Make my 7-day plan": deterministic, stored in localStorage, today's step shows up on Today.
  function wirePlanMaker(box) {
    const slot = document.createElement("div");
    slot.dataset.planSlot = "";
    slot.className = "flex flex-col gap-3";
    slot.innerHTML = `<button class="${btnPrimary}" data-plan-make="" type="button"><span class="material-symbols-outlined text-[20px]">event_available</span>Make my 7-day plan</button>`;
    box.querySelector("[data-again]").before(slot);
    slot.querySelector("[data-plan-make]").onclick = () => {
      const plan = buildPlan(result, store.progress.dayKey());
      savePlan(plan);
      slot.innerHTML = `${planHtml(plan, store.progress.dayKey())}<p class="font-label-md text-label-md text-on-surface-variant text-center">Today's drill will show up on your Today screen.</p>`;
      toast("7-day plan ready", { iconName: "event_available" });
    };
  }

  // #/coach?plan=today: today's drill from the saved plan, with a timer and a Done button.
  function showPlanToday() {
    show("[data-pick]", false);
    const box = q("[data-plan-today]");
    box.classList.remove("hidden");
    const plan = loadPlan();
    const key = store.progress.dayKey();
    const n = plan ? dayNumber(plan, key) : 0;
    const d = n ? plan.days[n - 1] : null;
    if (!d || d.kind === "rest" || d.doneAt) {
      const msg = !plan ? "No plan yet. Analyse a video and tap Make my 7-day plan." : !n ? "Your 7 days are over. Film a new clip to see how far you came." : d.kind === "rest" ? "Rest day today. Muscles grow when you rest." : "Today's drill is done. See you tomorrow, machane!";
      box.innerHTML = `<section class="${card}"><p data-plan-msg="">${esc(msg)}</p><a class="${btnPrimary}" href="#/today">Back to Today</a></section>${plan ? planHtml(plan, key) : ""}`;
      return;
    }
    box.innerHTML = `<section class="${card}" data-plan-drill="">
      <div class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Day ${d.day} of 7 · ${esc(plan.game)}</div>
      <h2 class="font-headline-sm text-headline-sm">${esc(d.name)}</h2>
      <p class="bg-tertiary-fixed text-on-tertiary-fixed rounded-lg px-3 py-2"><b>Focus: </b>${esc(d.focus)}${d.tip && d.tip !== d.focus ? `. ${esc(d.tip)}` : ""}</p>
      ${d.steps.length ? `<ol class="list-decimal pl-5 flex flex-col gap-1">${d.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}
      <p class="font-label-lg text-label-lg text-primary">${d.minutes} min</p>
      <p class="font-headline-sm text-headline-sm text-center text-primary" data-plan-timer="">${formatClock(d.minutes * 60)}</p>
      <div class="grid grid-cols-2 gap-3">
        <button class="${btnGhost}" data-plan-start="" type="button"><span class="material-symbols-outlined text-[20px]">timer</span><span data-plan-start-label="">Start timer</span></button>
        <button class="${btnPrimary}" data-plan-done="" type="button"><span class="material-symbols-outlined text-[20px]">check</span>Done</button>
      </div>
    </section>${planHtml(plan, key)}`;
    const timerEl = box.querySelector("[data-plan-timer]");
    box.querySelector("[data-plan-start]").onclick = () => {
      clearInterval(drillTimer);
      let left = d.minutes * 60;
      const tick = () => {
        timerEl.textContent = left > 0 ? formatClock(left) : "Time! Tap Done.";
        if (left-- <= 0) clearInterval(drillTimer);
      };
      tick();
      drillTimer = setInterval(tick, 1000);
    };
    box.querySelector("[data-plan-done]").onclick = () => {
      clearInterval(drillTimer);
      savePlan(markDone(plan, d.day));
      store.update((st) => {
        const day = st.days[key] ?? store.progress.emptyDay();
        return { ...st, xp: st.xp + DONE_XP, days: { ...st.days, [key]: { ...day, xp: day.xp + DONE_XP, timeline: [...day.timeline, { t: Date.now(), kind: "session:coach", reps: 0 }] } } };
      });
      toast(`Drill done! +${DONE_XP} XP`, { iconName: "emoji_events" });
      location.hash = "#/today";
    };
  }

  function showResult() {
    const box = q("[data-result]");
    box.innerHTML = resultHtml(result, frames);
    panels("result");
    const sinceHtmlStr = sinceHtml(since, result.progress_note);
    if (sinceHtmlStr) box.querySelector("[data-summary]").insertAdjacentHTML("afterend", sinceHtmlStr);
    wireReference(box);
    wirePlanMaker(box);
    paintProgress();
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
  paintProgress();
  sync();
  if (params.plan === "today") showPlanToday();

  return () => {
    alive = false;
    clearInterval(tipTimer);
    clearInterval(drillTimer);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  };
}
