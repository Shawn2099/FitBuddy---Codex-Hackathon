// One-line status for the Buddy tab hero. Pure.
export function clock12(time) {
  const m = String(time ?? "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "7:00 pm";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "pm" : "am"}`;
}

/** "Next call today at 7:00 pm" / "Next call tomorrow at 7:00 pm" / "Calls are off". */
export function nextCallLabel(on, time, now = new Date()) {
  if (!on) return "Calls are off";
  const m = String(time ?? "19:00").match(/^(\d{1,2}):(\d{2})$/);
  const mins = m ? Number(m[1]) * 60 + Number(m[2]) : 19 * 60;
  const today = mins > now.getHours() * 60 + now.getMinutes();
  return `Next call ${today ? "today" : "tomorrow"} at ${clock12(time)}`;
}
