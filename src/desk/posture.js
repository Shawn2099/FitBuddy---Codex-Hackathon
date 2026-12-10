// Posture watch: pure scoring on pose landmarks plus a sampler that opens the webcam for ~2 s, then closes it.
// Everything is deterministic and on-device; frames never leave the browser.
import { LM, distance, lineTiltDeg, midpoint, visible } from "../pose/geometry.js";

const KEY = "fitbuddy:posture";
const LOG_KEY = "fitbuddy:posture-log";
export const LIMITS = { slouch: 0.2, forward: 0.25, leanDeg: 8 };
const NEEDED = [LM.LEFT_EAR, LM.RIGHT_EAR, LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.NOSE];

/** Posture numbers of one frame, or null when head and shoulders are not all visible. */
export function measure(l) {
  if (!l || !visible(l, NEEDED, 0.5)) return null;
  const sw = distance(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
  if (sw < 0.05) return null;
  const sh = midpoint(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
  const ear = midpoint(l[LM.LEFT_EAR], l[LM.RIGHT_EAR]);
  return {
    gap: (sh.y - ear.y) / sw, // ear-to-shoulder height in shoulder widths: shrinks when slouching
    sw, // shoulder width on screen: grows when you lean in towards the screen
    roll: lineTiltDeg(l[LM.LEFT_EAR], l[LM.RIGHT_EAR]) - lineTiltDeg(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]),
    tilt: lineTiltDeg(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]),
    nose: (sh.y - l[LM.NOSE].y) / sw, // nose-to-shoulder-mid height, same idea as gap
  };
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

/** Median of several frames' measurements (ignores nulls); null when there are too few. */
export function summarize(measures, min = 3) {
  const m = measures.filter(Boolean);
  if (m.length < min) return null;
  const out = {};
  for (const k of ["gap", "sw", "roll", "tilt", "nose"]) out[k] = median(m.map((x) => x[k]));
  return out;
}

/** Compare a summary with the user's baseline. Returns { ok, issues: ['slouch'|'forward'|'lean'] }. */
export function score(baseline, now) {
  const issues = [];
  if (!baseline || !now) return { ok: true, issues };
  if (baseline.gap > 0 && now.gap < baseline.gap * (1 - LIMITS.slouch)) issues.push("slouch");
  if (now.sw > baseline.sw * (1 + LIMITS.forward)) issues.push("forward");
  if (Math.abs(now.tilt - baseline.tilt) > LIMITS.leanDeg) issues.push("lean");
  return { ok: issues.length === 0, issues };
}

const LINES = {
  slouch: ["Nivarnu irikku, eda! Shoulders back 🙆", "Ayyo, kutthi irikkalle! Sit tall for me 🙆"],
  forward: ["Screen-ine ithra aduthu vendaa, eda! Konjam pinnottu 🙈", "Thala munnottu pokunnu! Chin back, eda 🙆"],
  lean: ["Oru vashathekku saayunnu! Pelvis neraye vech irikku 🙆", "Kurachu neratte irikku, eda. Shoulders level aakku 🙆"],
};
export const PRAISE = ["Adipoli posture, eda! 🙌", "Kidu! Straight ayi irikkunnu 👌", "Poli! Nannayi irikkunnu 😎"];

/** Kind Manglish line for the worst issue (slouch first). */
export function lineFor(issues, n = 0) {
  const k = ["slouch", "forward", "lean"].find((i) => issues.includes(i));
  return k ? LINES[k][n % LINES[k].length] : PRAISE[n % PRAISE.length];
}

export function loadBaseline(storage = globalThis.localStorage) {
  try {
    const b = JSON.parse(storage?.getItem(KEY) ?? "null");
    return b && typeof b.gap === "number" && typeof b.sw === "number" ? b : null;
  } catch {
    return null;
  }
}
export const saveBaseline = (b, storage = globalThis.localStorage) => storage?.setItem(KEY, JSON.stringify(b));

/** Append a check to the log (kept to the last 200); returns today's bad-check count. */
export function logCheck(result, now = Date.now(), storage = globalThis.localStorage) {
  let log;
  try {
    log = JSON.parse(storage?.getItem(LOG_KEY) ?? "[]");
  } catch {
    log = [];
  }
  log.push({ t: now, ok: result.ok, issues: result.issues });
  log = log.slice(-200);
  storage?.setItem(LOG_KEY, JSON.stringify(log));
  const day = new Date(now).toDateString();
  return log.filter((e) => !e.ok && new Date(e.t).toDateString() === day).length;
}

/**
 * Open the camera on a hidden video, sample the pose for `ms`, close the camera (always).
 * Returns the summary or null (nobody in frame). Deps are injected so this is testable.
 */
export async function sample({ openCamera, stopCamera, getEstimator, ms = 2000, every = 150, doc = document }) {
  const video = doc.createElement("video");
  video.muted = true;
  video.playsInline = true;
  let stream;
  try {
    stream = await openCamera(video, "user");
    const est = await getEstimator();
    const frames = [];
    const t0 = Date.now();
    const valid = () => frames.filter(Boolean).length;
    // At least `ms`, and until a few good frames are in (slow machines), but never more than 4x as long.
    while (Date.now() - t0 < ms * 4 && !(Date.now() - t0 >= ms && valid() >= 4)) {
      if (video.readyState >= 2) frames.push(measure(est.detect(video)));
      await new Promise((r) => setTimeout(r, every));
    }
    return summarize(frames);
  } finally {
    stopCamera(stream);
    video.srcObject = null;
  }
}

/**
 * Periodic watcher. isBusy() lets the host skip a check (workout running). onResult gets
 * { ok, issues, streak } for each real check. Returns { start, stop, checkNow, calibrate, running }.
 */
export function createWatch({ run, isBusy = () => false, onResult, onCalibrated, onSkip, intervalMs = 20 * 60000, now = Date.now }) {
  let timer = 0;
  let streak = 0;
  let inFlight = false;
  const guarded = async (fn) => {
    if (inFlight) return null;
    inFlight = true;
    try {
      return await fn();
    } finally {
      inFlight = false;
    }
  };
  async function checkNow() {
    if (isBusy()) return onSkip?.("busy");
    const base = loadBaseline();
    if (!base) return onSkip?.("uncalibrated");
    const res = await guarded(() => run(2000).catch((e) => (console.warn("[posture]", e), undefined)));
    if (res === null || res === undefined) return onSkip?.(res === null ? "nobody" : "error");
    const r = score(base, res);
    streak = r.ok ? streak + 1 : 0;
    logCheck(r, now());
    onResult?.({ ...r, streak, measured: res });
  }
  async function calibrate() {
    const res = await guarded(() => run(3000).catch((e) => (console.warn("[posture]", e), undefined)));
    if (!res) return onSkip?.("nobody");
    saveBaseline({ ...res, at: now() });
    onCalibrated?.(res);
  }
  return {
    get running() {
      return Boolean(timer);
    },
    checkNow,
    calibrate,
    start() {
      this.stop();
      timer = setInterval(checkNow, intervalMs);
    },
    stop() {
      clearInterval(timer);
      timer = 0;
    },
  };
}
