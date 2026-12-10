// Pure game-feel math: combo multiplier, tier names, milestone callouts. No DOM, unit tested.
export const BASE_XP = 5;

/** Consecutive clean reps -> multiplier: x2 at 3, x3 at 6, x4 at 10. */
export function multiplier(combo) {
  if (combo >= 10) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

export function tierName(mult) {
  return mult >= 4 ? "ADIPOLI" : mult === 3 ? "POLI" : "KIDU";
}

/** XP shown for one rep at this multiplier (display only; stored XP math lives in state). */
export function xpForRep(mult) {
  return BASE_XP * mult;
}

/** Extra XP shown on top of the plain 5 per rep. */
export function bonusForRep(mult) {
  return BASE_XP * (mult - 1);
}

/** Manglish callout for a rep, or null. */
export function milestoneFor({ count, target }) {
  if (count >= target) return null;
  if (count === 1) return "Here we go!";
  if (target >= 4 && count === target - 1) return "Last two, eda!";
  if (target >= 6 && count === Math.round(target / 2)) return "Pakuthi aayi! (halfway)";
  return null;
}
