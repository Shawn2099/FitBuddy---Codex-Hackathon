// Buddy check-in call: the accountability core. A full-screen "incoming call" where GPT-Live asks about your day,
// calls out what you skipped, and ends with ONE promise and a deadline. Promises live in state/promises.js.
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import tpl from "../templates/call.tpl?raw";
import * as store from "../store.js";
import { coach } from "../coach/coach.js";
import { addPromise, markPromise, listPromises, recordCall, buildCallContext } from "../state/promises.js";
import { listMemory, memoryBrief, rememberLine, recordSession, turnCollector } from "../state/memory.js";
import { vibrate } from "../audio/sfx.js";
import { showPermission } from "../ui/permission.js";
import { healthLine } from "../health/googleHealth.js";
import { refreshHealth } from "../health/client.js";

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const clock = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

let activeBuzz = 0; // the ringing buzz; one at a time, even after "call me back" re-renders

export function render(app) {
  clearInterval(activeBuzz);
  const s = store.get();
  const name = s.profile?.name || "";
  const open = listPromises().filter((p) => p.status === "open");
  view(app, tpl, {
    photo: buddyPhoto(),
    greeting: name ? `${name}, your buddy is calling` : "Your buddy is calling",
    sub: open.length ? `About: ${open[0].text}` : "Let's talk about your day",
  });

  const made = [];
  const marks = { kept: 0, broken: 0 };
  const talk = turnCollector();
  const logged = [];
  let startMode = null;
  let startedAt = 0;
  let timer = 0;
  let raf = 0;
  let live = false;
  let ended = false;
  let capSide = "";

  const show = (name) => {
    for (const el of app.querySelectorAll("[data-view]")) {
      const on = el.dataset.view === name;
      el.classList.toggle("hidden", !on);
      el.classList.toggle("flex", on);
    }
  };
  show("ring");
  const buzz = setInterval(() => vibrate([300, 200, 300]), 2500);
  activeBuzz = buzz;
  let failed = false;

  const tools = {
    make_promise({ text, due }) {
      const p = addPromise({ text, due });
      made.push(p);
      return { saved: true, id: p.id, due: clock(p.due) };
    },
    mark_promise({ id, status }) {
      const p = markPromise(id, status);
      if (!p) throw new Error("no such promise");
      if (status in marks) marks[status]++;
      return { id, status: p.status };
    },
    log_item({ item }) {
      if (!store.progress.LOG_ITEMS[item]) throw new Error(`unknown item ${item}`);
      const r = store.logItem(item);
      logged.push(item);
      return { logged: item, reply: r.reply };
    },
    start_workout({ mode }) {
      startMode = mode === "home" ? "home" : "desk";
      setTimeout(() => hangUp(), 8000); // let the buddy finish saying goodbye
      return { will_start_after_call: startMode };
    },
  };

  function caption(side, text) {
    if (!text) return;
    talk.add(side, text);
    const box = $(`[data-cap-${side}]`, app);
    const p = $(`[data-cap-${side}-text]`, app);
    if (capSide !== side) p.textContent = ""; // new turn replaces the old caption of that side
    capSide = side;
    p.textContent = (p.textContent + text).trimStart().slice(-220);
    box.classList.remove("hidden");
  }

  function animate() {
    const lvl = coach.level();
    $("[data-pulse]", app).style.transform = `scale(${1 + lvl * 0.45})`;
    $("[data-avatar]", app).style.transform = `scale(${1 + lvl * 0.06})`;
    raf = requestAnimationFrame(animate);
  }

  function summary() {
    show("summary");
    $("[data-sum-title]", app).textContent = failed ? "Couldn't connect, eda" : made.length ? "Promise made. I'm watching 👀" : "No promise yet, eda";
    for (const el of [$("[data-sum-promises]", app), $("[data-sum-logs]", app)]) el.parentElement.classList.toggle("hidden", failed);
    $("[data-sum-label]", app).textContent = failed ? "Call didn't go through" : "Call ended";
    const ul = $("[data-sum-promises]", app);
    ul.replaceChildren(
      ...(made.length ? made : [null]).map((p) => {
        const li = document.createElement("li");
        li.className = "font-title-md text-title-md";
        li.textContent = p ? `${p.text} · by ${clock(p.due)}` : "Nothing yet. Even 10 squats counts.";
        return li;
      }),
    );
    const logs = $("[data-sum-logs]", app);
    logs.replaceChildren(
      ...(logged.length ? logged : [null]).map((item) => {
        const li = document.createElement("li");
        li.className = "px-3 py-1.5 rounded-lg bg-surface-container font-label-md text-label-md";
        li.textContent = item ? store.progress.LOG_ITEMS[item].label : "Nothing logged";
        return li;
      }),
    );
    const mem = $("[data-sum-memory]", app);
    const line = rememberLine(listMemory());
    mem.textContent = line;
    mem.classList.toggle("hidden", !line);
    const start = $("[data-start]", app);
    start.setAttribute("href", `#/setup?mode=${startMode ?? (s.profile?.mode === "home" ? "home" : "desk")}`);
  }

  function hangUp() {
    if (ended) return;
    ended = true;
    clearInterval(timer);
    cancelAnimationFrame(raf);
    coach.hangUp();
    if (startedAt) recordCall("answered", { seconds: Math.round((Date.now() - startedAt) / 1000), promises: made.length });
    summary();
    const day = store.progress.dayStats(store.get());
    recordSession({ kind: "call", turns: talk.turns, made: made.length, ...marks, skipped: day.sessions === 0 }).then(() => {
      if (document.body.contains(app.querySelector("[data-sum-memory]"))) summary();
    });
  }

  $("[data-decline]", app).onclick = () => {
    clearInterval(buzz);
    recordCall("declined");
    show("declined");
  };
  $("[data-retry]", app).onclick = () => render(app);

  $("[data-accept]", app).onclick = async () => {
    clearInterval(buzz);
    show("call");
    const status = $("[data-status]", app);
    const brief = memoryBrief(listMemory());
    const health = healthLine((await refreshHealth({ maxAge: 10 * 60000, timeout: 2500 }))?.today); // "" when Google Health is not connected
    const context = [buildCallContext(store.get(), listPromises()), health, brief ? `Memory of past calls: ${brief}` : ""].filter(Boolean).join("\n");
    const mode = await coach.start({
      name,
      mode: "call",
      context,
      tools,
      onTranscript: caption,
    });
    if (ended) return;
    if (mode !== "live" && coach.micError) {
      coach.hangUp();
      show("ring");
      showPermission({
        error: coach.micError,
        device: "microphone",
        onRetry: () => $("[data-accept]", app).click(),
        fallback: { label: "Type instead", icon: "keyboard", onClick: () => (location.hash = "#/buddy") },
      });
      return;
    }
    if (mode !== "live") {
      failed = true;
      status.textContent = "Buddy's line is busy. Try again soon";
      coach.hangUp();
      setTimeout(() => !ended && summary(), 2500);
      return;
    }
    live = true;
    startedAt = Date.now();
    status.textContent = "On call";
    timer = setInterval(() => ($("[data-timer]", app).textContent = fmtTime(Math.round((Date.now() - startedAt) / 1000))), 500);
    raf = requestAnimationFrame(animate);
  };

  $("[data-mute]", app).onclick = (e) => {
    const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
    e.currentTarget.setAttribute("aria-pressed", String(on));
    coach.setMuted(on);
    $("[data-mute-icon]", app).textContent = on ? "mic_off" : "mic";
    $("[data-mute-label]", app).textContent = on ? "Unmute" : "Mute";
  };
  $("[data-hangup]", app).onclick = hangUp;

  return () => {
    clearInterval(buzz);
    clearInterval(activeBuzz);
    clearInterval(timer);
    cancelAnimationFrame(raf);
    if (live && !ended) coach.hangUp();
    ended = true;
  };
}
