// Badges derived from progress (nothing extra stored).

export const BADGES = [
  { id: "chaya", label: "Chaya Earned", icon: "local_cafe", hint: "Your first rep" },
  { id: "spine", label: "Spine Saver", icon: "accessibility_new", hint: "3 desk snacks in one day" },
  { id: "hydration", label: "Hydration Hero", icon: "water_drop", hint: "8 waters in one day" },
  { id: "kalari", label: "Kalari Starter", icon: "sports_martial_arts", hint: "100 reps in total" },
  { id: "vallam", label: "Vallam Champion", icon: "rowing", hint: "7 day streak" },
];

export function earnedBadges(state) {
  const days = Object.values(state.days ?? {});
  const totalReps = days.reduce((s, d) => s + (d.reps ?? 0), 0);
  const earned = new Set();
  if (totalReps >= 1) earned.add("chaya");
  if (days.some((d) => (d.deskBreaks ?? 0) >= 3)) earned.add("spine");
  if (days.some((d) => (d.logs?.water ?? 0) >= 8)) earned.add("hydration");
  if (totalReps >= 100) earned.add("kalari");
  if ((state.streak ?? 0) >= 7) earned.add("vallam");
  return earned;
}

/** Badges earned by `after` that `before` did not have. */
export function newBadges(before, after) {
  const had = earnedBadges(before);
  return BADGES.filter((b) => earnedBadges(after).has(b.id) && !had.has(b.id));
}
