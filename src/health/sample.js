// Sample Google Health numbers for demos: deterministic (seeded by the date), believable for a Kochi desk worker.
// Same shape as the server's /today response rows. Always shown with a "Sample data" label, never as real readings.
import { lastDays, localDayKey } from "./googleHealth.js";

function seeded(key) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
const between = (r, lo, hi) => lo + r() * (hi - lo);

/** @param {Date} now @returns {{at:number,date:string,today:object,days:object[],sample:true}} */
export function sampleHealth(now = new Date()) {
  const todayKey = localDayKey(now);
  let hour = now.getHours() + now.getMinutes() / 60;
  if (hour < 7) hour = 12; // placeholder numbers: never show an empty day at night
  const days = lastDays(todayKey, 7).map((date) => {
    const r = seeded(date);
    const isToday = date === todayKey;
    // Past days: 2,800-9,500. Today: a slow desk day, ~195 steps per hour after 7 am (about 2,140 by 6 pm).
    const steps = isToday ? Math.round((Math.max(0, Math.min(hour, 22) - 7) * between(r, 190, 200)) / 5) * 5 : Math.round(between(r, 2800, 9500));
    return {
      date,
      steps,
      sleepHours: Math.round(between(r, 5.8, 7.6) * 10) / 10,
      restingHr: Math.round(between(r, 64, 72)),
      avgHr: Math.round(between(r, 72, 84)),
      activeMinutes: Math.round(between(r, 12, 48)),
    };
  });
  return { at: now.getTime(), date: todayKey, today: days[days.length - 1], days, sample: true };
}
