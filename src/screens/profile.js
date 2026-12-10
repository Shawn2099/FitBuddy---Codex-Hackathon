// Profile: selfie, level, stat grid, this week's reps chart, badges (Stitch template).
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { tabBar } from "../ui/shell.js";
import tpl from "../templates/profile.tpl?raw";
import * as store from "../store.js";
import { BADGES, earnedBadges } from "../state/badges.js";

export function render(app) {
  drawProfile(app);
}

function drawProfile(app) {
  const s = store.get();
  const p = s.profile;
  const level = store.progress.levelFor(s.xp);
  const earned = earnedBadges(s);
  const week = lastSevenDays(s);
  const maxReps = Math.max(10, ...week.map((d) => d.reps));
  const totalReps = Object.values(s.days).reduce((a, d) => a + d.reps, 0);
  const weekReps = week.reduce((a, d) => a + d.reps, 0);
  const weekClean = week.reduce((a, d) => a + d.clean, 0);
  const bars = week.map((d, i) => {
    const h = d.reps ? Math.max(8, Math.round((d.reps / maxReps) * 95)) : 4;
    return { ...d, h, x: 20 + i * 40, y: (114 * (1 - h / 100) + 2).toFixed(0) };
  });
  const joined = p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "today";

  view(app, tpl, {
    tabbar: tabBar(""),
    streak: s.streak,
    xp: s.xp.toLocaleString("en-IN"),
    hearts: `${store.progress.hearts(s.hp)}/5`,
    photo: buddyPhoto(),
    name: p.name,
    level,
    joined,
    totalReps,
    form: weekReps ? Math.round((weekClean / weekReps) * 100) : 0,
    line: bars.map((b) => `${b.x},${b.y}`).join(" "),
    dots: bars,
    week: bars,
    noReps: !weekReps,
    earnedCount: earned.size,
    badgeCount: BADGES.length,
    badges: BADGES.map((b) => ({ ...b, earned: earned.has(b.id), icon: earned.has(b.id) ? b.icon : "lock" })),
  });
  $("[data-settings]", app).onclick = () => (location.hash = "#/settings");
  $("[data-back]", app).onclick = () => (location.hash = "#/today");
}

function lastSevenDays(s) {
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const day = s.days[store.progress.dayKey(d)];
    out.push({ label: labels[d.getDay()], reps: day?.reps ?? 0, clean: day?.cleanReps ?? 0, today: i === 0 });
  }
  return out;
}
