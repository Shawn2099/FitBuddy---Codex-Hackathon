// Session complete: XP, reps, form score, streak, new badges; confetti + chenda melam on level-up.
import confetti from "canvas-confetti";
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto, bounce } from "../ui/buddy.js";
import tpl from "../templates/summary.tpl?raw";
import * as store from "../store.js";
import { sfx } from "../audio/sfx.js";
import { newBadges } from "../state/badges.js";

export function render(app) {
  const r = store.runtime.lastResult;
  if (!r) {
    location.hash = "#/today";
    return;
  }
  const s = store.get();
  const level = store.progress.levelFor(s.xp);
  const badges = newBadges(r.before, s);

  view(app, tpl, {
    kicker: r.plan.mode === "desk" ? "DESK SNACK DONE" : "WORKOUT COMPLETE",
    headline: r.leveledUp ? "LEVEL UP!" : r.reps ? "POLI! ADIPOLI!" : "NO WORRIES, EDA!",
    leveledUp: r.leveledUp,
    levelLine: `LEVEL ${level}!`,
    cheer: r.leveledUp ? "You levelled up, eda!" : r.reps ? "Kidu work. Back to it, champ!" : "Next time, even one rep counts.",
    photo: buddyPhoto(),
    xpGain: r.xpGain,
    reps: r.reps,
    formScore: r.reps ? `${r.formScore}%` : "–",
    streak: s.streak,
    week: weekDots(s),
    badges,
  });

  $("[data-continue]", app).onclick = () => (location.hash = "#/today");
  const share = $("[data-share]", app);
  if (navigator.share) {
    share.onclick = () =>
      navigator
        .share({ title: "FitBuddy", text: `I just did ${r.reps} reps (+${r.xpGain} XP) with FitBuddy. ${s.streak} day streak!` })
        .catch(() => {});
  } else share.remove();

  requestAnimationFrame(() => {
    if (!r.reps) return;
    bounce($("[data-buddy-head]", app), r.leveledUp ? 2.5 : 1.5);
    if (r.leveledUp || badges.length) {
      sfx.melam();
      confetti({ particleCount: 140, spread: 80, origin: { y: 0.3 }, colors: ["#0fb5a3", "#ff8a1f", "#f6c445", "#ff5a5f"] });
    } else {
      sfx.rep();
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.3 }, colors: ["#0fb5a3", "#f6c445"] });
    }
  });
  return () => confetti.reset();
}

function weekDots(s) {
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  const out = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const day = s.days[store.progress.dayKey(d)];
    out.push({ label: labels[d.getDay()], active: Boolean(day && (day.sessions || Object.keys(day.logs).length)) });
  }
  return out;
}
