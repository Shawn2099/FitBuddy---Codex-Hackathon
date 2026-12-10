// Deterministic day score (0-100). The model only writes the words; the number is computed here.

export const WATER_GOAL = 8;

/** Promises due today (or undated): kept vs missed. Pending ones are not judged yet. */
export function promiseTally(promises = [], now = new Date()) {
  const today = new Date(now).toDateString();
  let kept = 0;
  let missed = 0;
  let pending = 0;
  if (!Array.isArray(promises)) return { kept, missed, pending };
  for (const p of promises) {
    if (!p || typeof p !== "object") continue;
    if (p.due != null) {
      const d = new Date(p.due);
      if (!Number.isNaN(d.getTime()) && d.toDateString() !== today) continue;
    }
    const status = String(p.status ?? "pending").toLowerCase();
    if (["kept", "done", "complete", "completed"].includes(status)) kept++;
    else if (["missed", "broken", "failed", "skipped"].includes(status)) missed++;
    else pending++;
  }
  return { kept, missed, pending };
}

/**
 * water 25 + workout 30 + promises 25 + sitting 20.
 * @param {{water:number, sessions:number, sitMinutes:number, deskBreaks:number, promises?:{kept:number, missed:number}}} d
 */
export function dayScore(d) {
  const water = Math.min(1, Math.max(0, d.water) / WATER_GOAL) * 25;
  const workout = d.sessions >= 2 ? 30 : d.sessions === 1 ? 24 : 0;
  const judged = (d.promises?.kept ?? 0) + (d.promises?.missed ?? 0);
  // Free points (no promises made, sitting little) only count once the user did something today:
  // a brand-new profile with zero activity must not start at 45.
  const engaged = d.water > 0 || d.sessions > 0 || d.deskBreaks > 0 || judged > 0;
  const promises = judged ? ((d.promises.kept ?? 0) / judged) * 25 : engaged ? 25 : 0; // none made: nothing broken
  // Each desk break buys back 30 sitting minutes; under 2 hours is full marks, 8 hours is zero.
  // No tracked sitting at all means nothing is known yet, so no credit.
  const effective = Math.max(0, d.sitMinutes - 30 * d.deskBreaks);
  const sitting = d.sitMinutes > 0 || d.deskBreaks > 0 ? Math.min(1, Math.max(0, 1 - (effective - 120) / 360)) * 20 * (engaged ? 1 : 0.4) : 0;
  return Math.round(water + workout + promises + sitting);
}
