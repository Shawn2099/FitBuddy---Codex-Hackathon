// Excuse memory: what each call or workout chat produced, and patterns computed from it (all deterministic).
// Entry: {at, kind: "call"|"workout", transcript, excuses:[{text,category}], mood, summary, made, kept, broken, skipped}
const KEY = "fitbuddy:memory";
const MAX_ENTRIES = 30;
const MAX_TRANSCRIPT = 1500;
const DAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

export function listMemory() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function addMemory(entry) {
  const e = { ...entry, at: entry.at ?? new Date().toISOString(), transcript: String(entry.transcript ?? "").slice(-MAX_TRANSCRIPT) };
  const list = [...listMemory(), e].slice(-MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full: skip.
  }
  return e;
}

/** Fold both sides of a call into one readable transcript. turns: [{side:"user"|"buddy", text}] */
export function formatTranscript(turns) {
  return turns.filter((t) => t.text.trim()).map((t) => `${t.side === "user" ? "User" : "Buddy"}: ${t.text.trim()}`).join("\n");
}

const part = (h) => (h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");

/** An entry counts as a skip day when it reports skipped work or any excuse. */
const isSkip = (e) => e.skipped || (e.excuses?.length ?? 0) > 0;

export function patterns(entries, now = Date.now()) {
  const calls = entries.filter((e) => e.kind === "call");
  const skipByDay = {};
  const seenByDay = {};
  const skipParts = {};
  const cats = {};
  for (const e of calls) {
    const d = new Date(e.at);
    seenByDay[d.getDay()] = (seenByDay[d.getDay()] ?? 0) + 1;
    if (isSkip(e)) {
      skipByDay[d.getDay()] = (skipByDay[d.getDay()] ?? 0) + 1;
      skipParts[part(d.getHours())] = (skipParts[part(d.getHours())] ?? 0) + 1;
    }
    for (const x of e.excuses ?? []) cats[x.category] = (cats[x.category] ?? 0) + 1;
  }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  const td = top(skipByDay);
  const tp = top(skipParts);
  const tc = top(cats);
  const made = entries.reduce((s, e) => s + (e.made ?? 0), 0);
  const kept = entries.reduce((s, e) => s + (e.kept ?? 0), 0);
  const broken = entries.reduce((s, e) => s + (e.broken ?? 0), 0);
  return {
    worstDay: td && td[1] >= 2 ? { day: DAYS[td[0]], skipped: td[1], seen: seenByDay[td[0]] } : null,
    skipTime: tp && tp[1] >= 2 ? tp[0] : null,
    keepRate: kept + broken >= 2 ? Math.round((kept / (kept + broken)) * 100) : null,
    made,
    topExcuse: tc ? { category: tc[0], count: tc[1] } : null,
    calls: calls.length,
    now,
  };
}

/** Compact brief for the next call's instructions, at most 600 chars. */
export function memoryBrief(entries) {
  if (!entries.length) return "";
  const p = patterns(entries);
  const bits = [];
  if (p.worstDay) bits.push(`Skips ${p.worstDay.day} (${p.worstDay.skipped} of ${p.worstDay.seen} calls)`);
  if (p.skipTime) bits.push(`usually in the ${p.skipTime}`);
  if (p.keepRate !== null) bits.push(`keeps ${p.keepRate}% of promises`);
  if (p.topExcuse && p.topExcuse.count >= 2) bits.push(`most common excuse: ${p.topExcuse.category} (${p.topExcuse.count}x)`);
  const recent = entries.filter((e) => e.kind === "call" && e.summary).slice(-3).map((e) => `${new Date(e.at).toLocaleDateString("en-IN", { weekday: "short" })}: ${e.summary}`);
  const ex = [...new Set(entries.slice(-6).flatMap((e) => (e.excuses ?? []).map((x) => x.text)))].slice(-3);
  const out = [
    bits.length ? `Patterns: ${bits.join(", ")}.` : "",
    recent.length ? `Last calls: ${recent.join(" | ")}.` : "",
    ex.length ? `Excuses heard: ${ex.map((t) => `"${t}"`).join(", ")}.` : "",
    "Use this naturally and kindly, never shaming.",
  ].filter(Boolean).join(" ");
  return out.length <= 600 ? out : `${out.slice(0, 597)}...`;
}

/** One line for the hang-up summary, or "" when there is nothing solid to say yet. */
export function rememberLine(entries) {
  const p = patterns(entries);
  if (p.worstDay) return `Buddy remembers: you skip ${p.worstDay.day} ${p.worstDay.skipped}/${p.worstDay.seen} times`;
  if (p.keepRate !== null) return `Buddy remembers: you keep ${p.keepRate}% of your promises`;
  if (p.topExcuse) return `Buddy remembers: your go-to excuse is "${p.topExcuse.category}"`;
  return "";
}

/** Collects transcript deltas into turns. Feed it (side, delta); read `.turns`. */
export function turnCollector() {
  const turns = [];
  return {
    turns,
    add(side, delta) {
      if (!delta) return;
      if (turns.at(-1)?.side === side) turns.at(-1).text += delta;
      else turns.push({ side, text: delta });
    },
  };
}

/**
 * Save what happened in a call or workout chat. Asks the server for excuses/mood/summary (best effort),
 * then stores the entry. Resolves with the saved entry, or null when nobody said anything.
 */
export async function recordSession({ kind, turns, made = 0, kept = 0, broken = 0, skipped = false }) {
  const transcript = formatTranscript(turns);
  if (!turns.some((t) => t.side === "user" && t.text.trim())) return null;
  let ai = { excuses: [], mood: "neutral", one_line_summary: "" };
  try {
    const r = await fetch("/api/memory/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
      keepalive: transcript.length < 6000,
    });
    if (r.ok) ai = await r.json();
  } catch {
    // Offline or server off: still keep the transcript.
  }
  return addMemory({ kind, transcript, excuses: ai.excuses, mood: ai.mood, summary: ai.one_line_summary, made, kept, broken, skipped });
}
