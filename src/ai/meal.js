// Which quick-log counter a snapped meal moves.
export function logItemFor(meal) {
  const names = (meal.items ?? []).map((i) => i.name).join(" ");
  if (/\b(chai|tea|chaya)\b/i.test(names)) return "chai";
  if (meal.kind === "snack") return "snack";
  if (meal.kind === "meal") return "meal";
  return null;
}
