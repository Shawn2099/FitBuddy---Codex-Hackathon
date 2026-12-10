// Pure text helpers for notifications.
/** "Logged from notification: 2 water, 1 snack" */
export function queueSummary(items) {
  const counts = {};
  for (const i of items) counts[i] = (counts[i] ?? 0) + 1;
  const parts = Object.entries(counts).map(([k, n]) => `${n} ${k}`);
  return parts.length ? `Logged from notification: ${parts.join(", ")}` : "";
}
