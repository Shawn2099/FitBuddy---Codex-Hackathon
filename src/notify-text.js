// Pure text helpers for notifications.
/** "Logged from notification: 2 water, 1 snack" */
export function queueSummary(items) {
  const counts = {};
  for (const i of items) counts[i] = (counts[i] ?? 0) + 1;
  const parts = Object.entries(counts).map(([k, n]) => `${n} ${k}`);
  return parts.length ? `Logged from notification: ${parts.join(", ")}` : "";
}

// --- Buddy voice: warm Kochi friend, light Manglish, at most one Malayalam word per sentence, never shaming. ---
/** Deterministic pick: the same seed always gives the same variant; changing seeds rotate through the list. */
export function pickVariant(list, seed = 0) {
  const n = Math.floor(Number(seed));
  return list[(Number.isFinite(n) ? Math.abs(n) : 0) % list.length];
}

/** Returns a function that walks through `list` in order and wraps around (for in-app bubbles). */
export function cycler(list, start = 0) {
  let i = start;
  return () => list[i++ % list.length];
}

export const NUDGE_TITLES = {
  water: ["Water break, eda?", "Sip time, machane", "Your water is waiting", "Quick sip, scene illa"],
  move: ["Time to move!", "Stand up, eda!", "Tiny break, machane?", "Legs want a stretch"],
};

export const NUDGE_TEXT = {
  move: [
    (min) => `Eda, ${min} min sitting! 1-min desk snack?`,
    (min) => `${min} min on the chair. Stand up with me, machane?`,
    (min) => `Long sit, ${min} min. One minute and you are done, promise.`,
    (min) => `Your back says hi after ${min} min. Quick stretch, eda?`,
  ],
  snack: [
    () => "Enjoy the snack! 10 squats later?",
    () => "Nice snack, machane. 10 squats after, deal?",
    () => "Snack done? Pay it back with 10 squats, eda.",
  ],
  water: [
    (n) => `Water break, eda? You're at ${n} today.`,
    (n) => `Only ${n} glasses so far. One now, machane?`,
    (n) => `${n} glasses today. Sip first, scene illa after.`,
    (n) => `Water time! ${n} so far, let's make it one more.`,
  ],
};

export function nudgeTitle(kind, seed = 0) {
  return pickVariant(NUDGE_TITLES[kind] ?? NUDGE_TITLES.move, seed);
}

export function nudgeText(kind, arg, seed = 0) {
  return pickVariant(NUDGE_TEXT[kind], seed)(arg);
}

// In-app bubble copy (pet window).
export const PET_TEXT = {
  praise: ["Kidu!", "Pwoli!", "Adipoli!", "Super, eda!", "Nice one!"],
  later: ["Okay, 10 more minutes. I'm watching!", "Fine, 10 minutes. I will remind you, eda.", "10 more minutes. Promise is a promise!", "Okay, later. I'm not forgetting, machane."],
  combo: [(c) => `x${c} combo! Theeyaa! 🔥`, (c) => `x${c} in a row, pwoli! 🔥`, (c) => `x${c} combo, machane! Keep going!`],
  done: [
    (r, xp) => `Adipoli! ${r} reps${xp} 🎉`,
    (r, xp) => `Pwoli work, eda! ${r} reps${xp} 🎉`,
    (r, xp) => `Kidu! ${r} reps done${xp} 🎉`,
  ],
  last: [(n) => `Last ${n}, eda!`, (n) => `Only ${n} more, machane!`, (n) => `${n} to go, you got this!`],
  hi: [(n) => `Hi ${n}! I'm right here. Tap me to log water or chai.`, (n) => `Hello ${n}, machane! Tap me for water or chai.`, (n) => `${n}! Tap me when you drink water or chai.`],
};
