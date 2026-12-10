// Personalised plan engine. Plain deterministic rules (no LLM): the AI coach only phrases the result.
import { EXERCISES, DESK_IDS } from "../reps/exercises.js";
import { nudgeText } from "../notify-text.js";

const BASE_REPS = { starting: 6, sometimes: 8, regular: 10 };
const ENERGY_DELTA = { sleepy: -2, okay: 0, pumped: 2 };
const AREA_TITLES = {
  neck: "Neck Saver",
  upperBack: "Shoulder Reset",
  shoulders: "Shoulder Reset",
  lowerBack: "Back Unlock",
  legs: "Chair Strength",
  knees: "Chair Strength",
};
const AREA_WORDS = {
  neck: "neck",
  upperBack: "upper back",
  lowerBack: "lower back",
  knees: "knee",
  wrists: "wrists",
  eyes: "eyes",
};
const SECONDS_PER_REP = 3;

/**
 * @param {object} profile  {level, pain: string[], screeningFlag?: boolean}
 * @param {object} ctx      {mode:'desk'|'home', energy, minutesSitting, history?: Record<id,{cleanStreak?:number, skips?:number}>}
 * @returns {{mode, title, exercises: {id:string,label:string,target:number}[], seconds:number, reason:string, safetyNote:string|null}}
 */
export function buildPlan(profile, ctx) {
  const level = BASE_REPS[profile.level] ? profile.level : "starting";
  const energy = ENERGY_DELTA[ctx.energy] !== undefined ? ctx.energy : "okay";
  const pain = profile.pain ?? [];
  const history = ctx.history ?? {};

  const ids = ctx.mode === "home" ? pickHome(profile, energy) : pickDesk(pain, energy, history, ctx.minutesSitting ?? 0, isOlder(profile));

  const exercises = ids.map((id) => ({
    id,
    label: EXERCISES[id].label,
    target: targetReps(id, level, energy, history[id]),
  }));

  const seconds = exercises.reduce((s, e) => s + e.target * SECONDS_PER_REP, 0) + 10 * exercises.length;
  return {
    mode: ctx.mode,
    title: ctx.mode === "home" ? homeTitle(energy) : deskTitle(ids, pain),
    exercises,
    seconds,
    reason: reasonFor(ctx, pain, energy),
    safetyNote: profile.screeningFlag
      ? "You flagged a health condition: keep it gentle and check with a doctor before harder workouts."
      : null,
  };
}

/** Gentler picks for older users: profile.age (years) of 55+, or profile.older === true. */
function isOlder(profile) {
  return profile.older === true || Number(profile.age) >= 55;
}

function pickDesk(pain, energy, history, minutesSitting, older = false) {
  const scored = DESK_IDS.map((id) => {
    const ex = EXERCISES[id];
    let score = ex.area.filter((a) => pain.includes(a)).length * 3;
    if (minutesSitting >= 90 && (id === "chestOpener" || id === "twist")) score += 1; // long sit: open the chest and spine
    if (id === "sitToStand") {
      // Chair stands: gentle on sore knees, easy when tired or older, and they break up a long sit.
      if (energy === "sleepy") score += 2;
      if (older) score += 3;
      if (minutesSitting >= 90) score += 1;
    }
    score -= 2 * (history[id]?.skips ?? 0); // swap out what the user keeps skipping
    return { id, score };
  });
  // Stable sort keeps catalogue order as the tie-break, so plans are reproducible.
  scored.sort((a, b) => b.score - a.score);
  const count = energy === "sleepy" ? 2 : 3;
  return scored.slice(0, count).map((s) => s.id);
}

function pickHome(profile, energy) {
  if (profile.screeningFlag || energy === "sleepy") return ["squat"];
  return ["squat", "situp"];
}

// Every move is 3 reps so a session finishes fast (user choice). The adaptive formula stays below
// for when longer sessions come back; QUICK_REPS short-circuits it.
const QUICK_REPS = 3;

function targetReps(id, level, energy, hist) {
  if (QUICK_REPS) return QUICK_REPS;
  let reps = BASE_REPS[level] + ENERGY_DELTA[energy];
  if ((hist?.cleanStreak ?? 0) >= 3) reps += 2; // three clean sessions in a row: level up
  if (id === "situp" || id === "sitToStand") reps = Math.round(reps * 0.8);
  return Math.max(4, reps);
}

function deskTitle(ids, pain) {
  const first = EXERCISES[ids[0]];
  const area = first.area.find((a) => pain.includes(a)) ?? first.area[0];
  return AREA_TITLES[area] ?? "Desk Wake-up";
}

function homeTitle(energy) {
  return energy === "pumped" ? "Power Squat Set" : energy === "sleepy" ? "Easy Squat Starter" : "Squat + Sit-up Combo";
}

function reasonFor(ctx, pain, energy) {
  const bits = [];
  if (ctx.mode === "desk") {
    const area = pain.find((a) => AREA_WORDS[a]);
    if (area) bits.push(`${AREA_WORDS[area]} pain`);
    if ((ctx.minutesSitting ?? 0) >= 20) bits.push(`${Math.round(ctx.minutesSitting)} min sitting`);
  }
  if (energy === "sleepy") bits.push("low energy, so shorter");
  if (energy === "pumped") bits.push("you're pumped, so a bit more");
  return bits.length ? `Picked for you: ${bits.join(" + ")}` : "Picked for you: a quick all-round reset";
}

/**
 * Nudges from today's data. Returns the single most useful one, or null.
 * @param {{hour:number, minutesSitting:number, logs:Record<string,number>, lastLog?:string}} ctx
 */
export function nextNudge(ctx) {
  const logs = ctx.logs ?? {};
  const seed = ctx.seed ?? ctx.hour * 7 + Math.round(ctx.minutesSitting);
  if (ctx.minutesSitting >= 50) {
    return { kind: "move", text: nudgeText("move", Math.round(ctx.minutesSitting), seed) };
  }
  if (ctx.lastLog === "snack") return { kind: "move", text: nudgeText("snack", 0, seed) };
  if (ctx.hour >= 15 && (logs.water ?? 0) < 3) {
    return { kind: "water", text: nudgeText("water", logs.water ?? 0, seed) };
  }
  return null;
}
