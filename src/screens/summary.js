// Session complete: XP, reps, form score, streak, new badges; confetti + chenda melam on level-up.
import confetti from "canvas-confetti";
import { html, icon, mount, $ } from "../ui/html.js";
import { buddyHtml, bounce } from "../ui/buddy.js";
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
  const week = weekDots(s);

  mount(
    app,
    html`<main class="screen items-center pb-10 text-center">
      <span class="chip mt-4 bg-gold-soft text-gold-dark">${icon("celebration", "text-base")} ${r.plan.mode === "desk" ? "Desk snack done" : "Workout complete"}</span>
      <h1 class="mt-2 text-4xl font-extrabold text-teal-deep">${r.leveledUp ? `Level ${level}!` : r.reps ? "Poli! Adipoli!" : "No worries, eda!"}</h1>
      <div class="mt-4" data-buddy-wrap>${buddyHtml({ size: 120, crown: r.leveledUp })}</div>
      <p class="mt-2 text-lg font-semibold text-marigold-dark">${r.leveledUp ? "You levelled up, eda!" : r.reps ? "Kidu work. Back to it, champ!" : "Next time, even one rep counts."}</p>

      <section class="mt-6 grid w-full grid-cols-3 gap-2">
        ${tile("diamond", `+${r.xpGain}`, "XP")}
        ${tile("repeat", r.reps, "Reps")}
        ${tile("verified", `${r.formScore}%`, "Form clean")}
      </section>

      <section class="card mt-4 w-full p-4 text-left">
        <p class="flex items-center gap-2 font-bold">${icon("local_fire_department", "text-marigold")} ${s.streak} day streak!</p>
        <div class="mt-3 flex justify-between">${week.map(
          (d) => html`<span class="grid size-9 place-items-center rounded-full text-xs font-bold ${d.active ? "bg-marigold text-white" : "border-2 border-line text-muted"}">${d.label}</span>`,
        )}</div>
      </section>

      ${badges.map(
        (b) => html`<section class="pop-in mt-4 flex w-full items-center gap-3 rounded-3xl border-2 border-b-4 border-gold-dark bg-gold-soft p-4 text-left">
          ${icon(b.icon, "text-4xl text-gold-dark")}
          <div><p class="text-xs font-bold tracking-widest text-gold-dark uppercase">New badge unlocked</p><p class="text-xl font-extrabold">${b.label}</p></div>
        </section>`,
      )}

      <section class="mt-4 w-full text-left text-sm">
        ${r.session.results.map(
          (x) => html`<p class="flex justify-between border-b border-line py-2"><span>${r.plan.exercises.find((e) => e.id === x.id).label}</span><b>${x.reps}/${x.target}</b></p>`,
        )}
      </section>

      <a href="#/today" class="btn-primary mt-8">Continue</a>
      <a href="#/day" class="mt-3 font-semibold text-teal-deep">See my day</a>
    </main>`,
  );

  requestAnimationFrame(() => {
    if (!r.reps) return;
    bounce($("[data-buddy-wrap]", app), r.leveledUp ? 2.5 : 1.5);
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

function tile(ic, value, label) {
  return html`<div class="card flex flex-col items-center py-4">${icon(ic, "text-2xl text-teal")}<b class="text-2xl">${value}</b><span class="text-xs text-muted">${label}</span></div>`;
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
