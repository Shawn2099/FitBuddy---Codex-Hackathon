// Games coach progress: key numbers per session, computed from the pose summaries (pure, no AI).
// Stored per game so the next analysis of the same game can say "better / worse / same".
const KEY = "fitbuddy:coach-progress";
const MAX_SESSIONS = 30;
const SAME_WITHIN = 5; // degrees

/** key -> label, which direction is the good one (null = just report the change). */
export const METRICS = {
  knee: { label: "Knee bend", good: "lower" },
  trunk: { label: "Trunk lean", good: "lower" },
  arm: { label: "Arm raise", good: "higher" },
  elbow: { label: "Elbow bend", good: null },
};

const KNOWN = ["kneeL", "kneeR", "elbowL", "elbowR", "shoulderL", "shoulderR", "trunkLean"];

/** Angles from a frame: the numeric `angles` object if present, else parsed from the summary text. */
export function anglesOf(frame) {
  if (frame?.angles && typeof frame.angles === "object") return frame.angles;
  const out = {};
  const text = String(frame?.summary ?? "");
  for (const k of KNOWN) {
    const m = text.match(new RegExp(`\\b${k} (\\d+)`));
    if (m) out[k] = Number(m[1]);
  }
  return out;
}

export function median(xs) {
  const a = xs.filter((x) => Number.isFinite(x)).sort((p, q) => p - q);
  if (!a.length) return null;
  const mid = a.length >> 1;
  return a.length % 2 ? a[mid] : Math.round((a[mid - 1] + a[mid]) / 2);
}

const pick = (a, keys, fn) => {
  const v = keys.map((k) => a[k]).filter((x) => Number.isFinite(x) && x > 0);
  return v.length ? fn(...v) : null;
};

/** Median per metric over all frames that show it (needs 3 frames, else null). */
export function metricsFromFrames(frames = []) {
  const per = { knee: [], trunk: [], arm: [], elbow: [] };
  for (const f of frames) {
    const a = anglesOf(f);
    per.knee.push(pick(a, ["kneeL", "kneeR"], Math.min));
    per.trunk.push(Number.isFinite(a.trunkLean) ? a.trunkLean : null);
    per.arm.push(pick(a, ["shoulderL", "shoulderR"], Math.max));
    per.elbow.push(pick(a, ["elbowL", "elbowR"], Math.min));
  }
  const out = {};
  for (const [k, list] of Object.entries(per)) {
    const seen = list.filter((x) => x != null);
    out[k] = seen.length >= 3 ? median(seen) : null;
  }
  return out;
}

/** Rows for the "Since last time" card. Only metrics present in both sessions. */
export function compareMetrics(prev, cur) {
  const rows = [];
  for (const [key, def] of Object.entries(METRICS)) {
    const from = prev?.[key];
    const to = cur?.[key];
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    const d = to - from;
    let verdict = "same";
    if (Math.abs(d) >= SAME_WITHIN) {
      if (!def.good) verdict = "changed";
      else verdict = (def.good === "lower" ? d < 0 : d > 0) ? "better" : "worse";
    }
    rows.push({ key, label: def.label, from, to, verdict, text: `${def.label} ${from}° → ${to}°, ${verdict}` });
  }
  return rows;
}

export const gameKey = (game) => String(game ?? "").trim().toLowerCase();

export function loadSessions() {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
}

export function saveSessions(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_SESSIONS)));
  } catch {
    // storage full: progress is a bonus
  }
}

/** Newest first. */
export function addSession(list, entry) {
  return [{ ...entry, game: gameKey(entry.game) }, ...list].slice(0, MAX_SESSIONS);
}

export function previousFor(list, game) {
  const k = gameKey(game);
  return list.find((s) => s.game === k) ?? null;
}

/** [{game, count, first, last, rows}] for the coach home: first vs latest session of each game. */
export function progressByGame(list) {
  const by = new Map();
  for (const s of [...list].reverse()) {
    const g = by.get(s.game) ?? { game: s.game, count: 0, first: null, last: null };
    g.count++;
    g.first ??= s;
    g.last = s;
    by.set(s.game, g);
  }
  return [...by.values()]
    .map((g) => ({ ...g, rows: g.count > 1 ? compareMetrics(g.first.metrics, g.last.metrics) : [] }))
    .sort((a, b) => b.last.at - a.last.at);
}

/** The small `previous` block sent to the server. */
export function previousPayload(s) {
  if (!s) return undefined;
  return {
    summary: String(s.summary ?? "").slice(0, 300),
    fixes: (s.fixes ?? []).slice(0, 3).map((f) => ({ title: String(f.title ?? "").slice(0, 80), how_to_fix: String(f.how_to_fix ?? "").slice(0, 300) })),
    metrics: Object.fromEntries(Object.keys(METRICS).map((k) => [k, Number.isFinite(s.metrics?.[k]) ? s.metrics[k] : null])),
  };
}
