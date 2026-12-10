// Coach tab: work out (office, home), learn a sport (games coach, live drill) and my 7-day plan.
import { view } from "../ui/tpl.js";
import tpl from "../templates/coachhub.tpl?raw";
import { topBar, tabBar } from "../ui/shell.js";
import * as store from "../store.js";
import { buildPlan } from "../plan/plan.js";
import { dayNumber, loadPlan } from "../state/coachPlan.js";
import { loadSessions, progressByGame } from "../state/coachProgress.js";

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function lengthLine(mode) {
  try {
    const s = store.get();
    const p = buildPlan(s.profile, { mode, energy: "okay", minutesSitting: store.minutesSitting(), history: s.history });
    return `${p.exercises.length} moves · ${Math.max(1, Math.round(p.seconds / 60))} min`;
  } catch {
    return mode === "desk" ? "About 1 min" : "About 10 min";
  }
}

/** Pure: what the "My plan" card shows for a saved plan on a given day. */
export function planSummary(plan, todayKey) {
  if (!plan) return null;
  const n = dayNumber(plan, todayKey);
  const drills = plan.days.filter((d) => d.kind === "drill");
  const doneCount = drills.filter((d) => d.doneAt).length;
  const today = n ? plan.days[n - 1] : null;
  const canStart = Boolean(today && today.kind === "drill" && !today.doneAt);
  const todayLine = !n
    ? "Your 7 days are over. Film a new clip to see how far you came."
    : today.kind === "rest"
      ? "Rest day today. Muscles grow when you rest."
      : today.doneAt
        ? "Today's drill is done. See you tomorrow, machane!"
        : `Day ${n}: ${today.name} (${today.minutes} min). ${today.focus}`;
  return {
    game: cap(plan.game),
    doneCount,
    total: drills.length,
    canStart,
    todayLine,
    days: plan.days.map((d) => ({ cls: d.doneAt ? "bg-primary-container" : d.day === n ? "bg-secondary-container" : "bg-surface-container-high" })),
  };
}

export function render(app) {
  const plan = planSummary(loadPlan(), store.progress.dayKey());
  const progress = progressByGame(loadSessions())
    .slice(0, 4)
    .map((g) => ({ game: cap(g.game), line: g.rows[0]?.text ?? `${g.count} session${g.count === 1 ? "" : "s"}. Film it again to see your numbers move.` }));
  view(app, tpl, {
    topbar: topBar(),
    tabbar: tabBar("coach"),
    deskLine: lengthLine("desk"),
    homeLine: lengthLine("home"),
    hasPlan: Boolean(plan),
    plan: plan ?? {},
    hasProgress: progress.length > 0,
    progress,
  });
}
