// My day: time sat, sitting breaks, reps, water, chai, snacks, a timeline, and one kind tip for tomorrow.
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { tabBar } from "../ui/shell.js";
import tpl from "../templates/day.tpl?raw";
import verdictTpl from "../templates/verdict.tpl?raw";
import { renderTpl } from "../ui/tpl.js";
import { toast } from "../ui/shell.js";
import { postAi } from "../ai/api.js";
import { shareImage } from "../ai/share.js";
import { buildStats, cachedVerdict, fetchVerdict } from "../ai/verdict.js";
import * as store from "../store.js";
import { mountHealthCard } from "../health/ui.js";

const { dayStats } = store.progress;

export function insightFor(day, hourNow = new Date().getHours()) {
  const water = day.logs.water ?? 0;
  if (water < 4 && hourNow >= 12) return "Tomorrow: 2 waters before 3 PM. Your body will thank you.";
  if (day.deskBreaks === 0 && day.sitMinutes >= 60) return "Tomorrow: one desk snack before lunch. Just 1 minute!";
  if (day.deskBreaks >= 3) return "Spine saved today! Same rhythm tomorrow, eda.";
  if (day.reps >= 50) return "Big rep day! Maybe a stretchy, easy day tomorrow.";
  if (!day.reps && !day.sessions && !day.deskBreaks && !water) return "Fresh day, eda. Start with one glass of water.";
  return "Solid day. Keep the streak glowing!";
}

// Stitch marker styles: water = teal, desk/session = marigold, everything else = gold snack dot.
const MARKS = {
  water: { bg: "bg-primary-container", fg: "text-on-primary", icon: "water_drop" },
  session: { bg: "bg-secondary-container", fg: "text-on-secondary", icon: "accessibility_new" },
  other: { bg: "bg-tertiary-fixed-dim", fg: "text-on-tertiary-fixed" },
};

/** Pure: last 7 days of water / move / intake for the weekly trend (days = store days map). */
export function weekTrend(days, keyOf, now = new Date()) {
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  const rows = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const day = days[keyOf(d)];
    const l = day?.logs ?? {};
    rows.push({
      d: labels[d.getDay()],
      today: i === 0,
      water: l.water ?? 0,
      move: (day?.deskBreaks ?? 0) + (day?.sessions ?? 0),
      intake: (l.meal ?? 0) + (l.snack ?? 0) + (l.chai ?? 0) + (l.fruit ?? 0),
    });
  }
  const spec = [
    ["water", "Water", "bg-primary-container", 8, "glasses"],
    ["move", "Move", "bg-secondary-container", 4, "moves"],
    ["intake", "Intake", "bg-tertiary-fixed-dim", 5, "items logged"],
  ];
  return spec.map(([key, label, cls, goal, unit]) => {
    const max = Math.max(goal, ...rows.map((r) => r[key]));
    const total = rows.reduce((a, r) => a + r[key], 0);
    return {
      key,
      label,
      note: `${total} ${unit} in 7 days`,
      bars: rows.map((r) => ({ d: r.d, h: r[key] ? Math.max(12, Math.round((r[key] / max) * 100)) : 8, cls: r[key] ? cls : "bg-outline-variant/50", tip: `${r[key]}` })),
    };
  });
}

export function render(app) {
  const s = store.get();
  const day = dayStats(s);
  const start = new Date();
  start.setHours(8, 0, 0, 0);
  const span = 12 * 3600000; // 8 AM - 8 PM
  const water = day.logs.water ?? 0;
  const fruit = day.logs.fruit ?? 0;

  const verdictInput = buildStats(s, day);
  const cached = cachedVerdict();
  view(app, tpl, {
    tabbar: tabBar("day"),
    verdict: renderTpl(verdictTpl, { score: verdictInput.score, headline: cached?.headline ?? "Buddy is thinking...", roast: cached?.roast ?? "" }),
    date: new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }),
    photo: buddyPhoto(),
    crown: day.xp >= 100,
    message: day.sessions ? "Solid work today, machane! Zero guilt, full vibes." : "Every move counts. Even one counts!",
    xp: day.xp,
    streak: s.streak,
    sat: `${Math.floor(day.sitMinutes / 60)}h ${day.sitMinutes % 60}m`,
    breaks: day.deskBreaks,
    reps: day.reps,
    water,
    waterPct: Math.min(100, Math.round((water / 8) * 100)),
    chai: day.logs.chai ?? 0,
    snacks: day.logs.snack ?? 0,
    fruit,
    fruitDone: fruit > 0,
    fruitNote: fruit > 0 ? "Banana or guava, nice!" : "A banana or guava would be nice",
    timeline: (day.timeline ?? []).map((e) => {
      const pct = Math.min(97, Math.max(3, ((e.t - start.getTime()) / span) * 100));
      const kind = e.kind.startsWith("session") ? "session" : e.kind;
      const m = MARKS[kind] ?? MARKS.other;
      return { pct: pct.toFixed(1), title: kind, bg: m.bg, fg: m.fg, icon: m.icon ?? store.progress.LOG_ITEMS[kind]?.icon ?? "circle" };
    }),
    insight: insightFor(day),
    trend: weekTrend(s.days, store.progress.dayKey),
  });

  for (const b of app.querySelectorAll("[data-close]")) b.onclick = () => (location.hash = "#/today");
  const share = $("[data-share]", app);
  if (navigator.share) {
    share.onclick = () =>
      navigator
        .share({ title: "My day with Buddy", text: `My day with FitBuddy: ${day.reps} reps, ${water}/8 water, ${s.streak} day streak!` })
        .catch(() => {});
  } else share.remove();

  mountHealthCard($("[data-health-card]", app));
  return wireVerdict(app, verdictInput, cached, s.streak);
}

let proofImage = null; // this session only: the image is too big for localStorage

function wireVerdict(app, { score, stats }, cached, streak) {
  const root = $("[data-verdict]", app);
  const q = (sel) => $(sel, root);
  const refresh = q("[data-v-refresh]");
  const send = q("[data-v-send]");
  const sendLabel = q("[data-v-send-label]");
  let verdict = cached;
  let alive = true;
  const showError = (msg) => {
    const el = q("[data-v-error]");
    el.textContent = msg ?? "";
    el.classList.toggle("hidden", !msg);
  };
  const paint = () => {
    q("[data-v-score]").textContent = String(score);
    q("[data-v-headline]").textContent = verdict?.headline ?? "Buddy is thinking...";
    q("[data-v-roast]").textContent = verdict?.roast ?? "";
    const task = q("[data-v-task]");
    task.textContent = verdict?.tomorrow_task ? `Tomorrow: ${verdict.tomorrow_task}` : "";
    task.classList.toggle("hidden", !verdict?.tomorrow_task);
    if (proofImage) {
      q("[data-v-img]").src = proofImage;
      q("[data-v-card]").classList.remove("hidden");
    }
  };
  async function load() {
    refresh.disabled = true;
    refresh.lastChild.textContent = "Thinking...";
    showError("");
    try {
      const v = await fetchVerdict({ score, stats });
      if (!alive) return;
      verdict = v;
      proofImage = null;
      q("[data-v-card]").classList.add("hidden");
    } catch (err) {
      if (alive) showError(err.message);
    }
    if (!alive) return;
    refresh.disabled = false;
    refresh.lastChild.textContent = "Refresh";
    paint();
  }
  async function sendProof() {
    send.disabled = true;
    showError("");
    const text = `Ente FitBuddy score today: ${score} \u{1F4AA} Hold me to it!`;
    try {
      if (!proofImage) {
        sendLabel.textContent = "Drawing... (up to 30 s)";
        proofImage = (await postAi("card", { streak, score }, 70000)).image;
        if (alive) paint();
      }
      sendLabel.textContent = "Sharing...";
      const how = await shareImage(proofImage, text);
      if (how === "downloaded") toast("Card saved", { iconName: "download", sub: "Send it to your accountability partner!" });
    } catch (err) {
      if (alive) showError(err.message);
    }
    if (!alive) return;
    send.disabled = false;
    sendLabel.textContent = proofImage ? "Share again" : "Send proof";
  }
  refresh.onclick = load;
  send.onclick = sendProof;
  paint();
  if (!verdict) load();
  return () => (alive = false);
}
