// My day: time sat, sitting breaks, reps, water, chai, snacks, a timeline, and one kind tip for tomorrow.
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { tabBar } from "../ui/shell.js";
import tpl from "../templates/day.tpl?raw";
import * as store from "../store.js";

const { dayStats } = store.progress;

export function insightFor(day, hourNow = new Date().getHours()) {
  const water = day.logs.water ?? 0;
  if (water < 4 && hourNow >= 12) return "Tomorrow: 2 waters before 3 PM. Your body will thank you.";
  if (day.deskBreaks === 0 && day.sitMinutes >= 60) return "Tomorrow: one desk snack before lunch. Just 1 minute!";
  if (day.deskBreaks >= 3) return "Spine saved today! Same rhythm tomorrow, eda.";
  if (day.reps >= 50) return "Big rep day! Maybe a stretchy, easy day tomorrow.";
  return "Solid day. Keep the streak glowing!";
}

// Stitch marker styles: water = teal, desk/session = marigold, everything else = gold snack dot.
const MARKS = {
  water: { bg: "bg-primary-container", fg: "text-on-primary", icon: "water_drop" },
  session: { bg: "bg-secondary-container", fg: "text-on-secondary", icon: "accessibility_new" },
  other: { bg: "bg-tertiary-fixed-dim", fg: "text-on-tertiary-fixed" },
};

export function render(app) {
  const s = store.get();
  const day = dayStats(s);
  const start = new Date();
  start.setHours(8, 0, 0, 0);
  const span = 12 * 3600000; // 8 AM - 8 PM
  const water = day.logs.water ?? 0;
  const fruit = day.logs.fruit ?? 0;

  view(app, tpl, {
    tabbar: tabBar("day"),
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
  });

  for (const b of app.querySelectorAll("[data-close]")) b.onclick = () => (location.hash = "#/today");
  const share = $("[data-share]", app);
  if (navigator.share) {
    share.onclick = () =>
      navigator
        .share({ title: "My day with Buddy", text: `My day with FitBuddy: ${day.reps} reps, ${water}/8 water, ${s.streak} day streak!` })
        .catch(() => {});
  } else share.remove();
}
