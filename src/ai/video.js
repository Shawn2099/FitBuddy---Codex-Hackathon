// Games coach, browser side: pull frames out of a video, measure joint angles with MediaPipe, build a text summary.
// Only the JPEG frames and the summary text are uploaded; the video itself never leaves the device.
import { LM, angleDeg } from "../pose/geometry.js";

export const MAX_VIDEO_S = 60;
export const CLIP_S = 30;
export const BASE_FRAMES = 12;
export const EXTRA_FRAMES = 4;
export const MAX_SIDE = 768;

/** n evenly spaced times inside [0, duration], away from the very first and last instant. */
export function frameTimes(duration, n = BASE_FRAMES) {
  const d = Math.min(duration, CLIP_S);
  if (!(d > 0)) return [];
  return Array.from({ length: n }, (_, i) => round1(((i + 0.5) / n) * d));
}

const round1 = (x) => Math.round(x * 10) / 10;

/** Index of the largest value (the fastest-moving step), or -1 for an empty list. */
export function peakIndex(diffs) {
  let best = -1;
  for (let i = 0; i < diffs.length; i++) if (best < 0 || diffs[i] > diffs[best]) best = i;
  return best;
}

/** Add `extra` times around `centre`, keeping everything sorted and at least 0.15 s from its neighbours. */
export function mergeTimes(base, centre, duration, extra = EXTRA_FRAMES) {
  const d = Math.min(duration, CLIP_S);
  const out = [...base];
  const step = Math.max(0.2, d / 60);
  const offsets = [-1.5, -0.5, 0.5, 1.5].slice(0, extra).map((k) => k * step);
  for (const o of offsets) {
    const t = round1(Math.min(d - 0.05, Math.max(0.05, centre + o)));
    if (out.every((x) => Math.abs(x - t) >= 0.15)) out.push(t);
  }
  return out.sort((a, b) => a - b);
}

export function formatClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const VIS = 0.5;
const ok = (...pts) => pts.every((p) => p && (p.visibility ?? 1) >= VIS);
const ang = (lm, a, b, c) => (ok(lm[a], lm[b], lm[c]) ? Math.round(angleDeg(lm[a], lm[b], lm[c])) : null);

/** Joint angles (degrees, null when the joint is not visible enough) from MediaPipe landmarks. */
export function jointAngles(lm) {
  const mid = (a, b) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2, visibility: Math.min(lm[a].visibility ?? 1, lm[b].visibility ?? 1) });
  let trunk = null;
  if (ok(lm[LM.LEFT_SHOULDER], lm[LM.RIGHT_SHOULDER], lm[LM.LEFT_HIP], lm[LM.RIGHT_HIP])) {
    const s = mid(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER);
    const h = mid(LM.LEFT_HIP, LM.RIGHT_HIP);
    trunk = Math.round((Math.atan2(Math.abs(s.x - h.x), Math.abs(h.y - s.y)) * 180) / Math.PI); // 0 = upright
  }
  return {
    kneeL: ang(lm, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE),
    kneeR: ang(lm, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE),
    hipL: ang(lm, LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_KNEE),
    hipR: ang(lm, LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_KNEE),
    elbowL: ang(lm, LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST),
    elbowR: ang(lm, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST),
    shoulderL: ang(lm, LM.LEFT_ELBOW, LM.LEFT_SHOULDER, LM.LEFT_HIP),
    shoulderR: ang(lm, LM.RIGHT_ELBOW, LM.RIGHT_SHOULDER, LM.RIGHT_HIP),
    trunkLean: trunk,
  };
}

/** One compact line per frame for the coach prompt. `lm` may be null (no person found). */
export function summarizeFrame(lm) {
  if (!lm) return "Pose: no person detected.";
  const a = jointAngles(lm);
  const shown = Object.entries(a).filter(([, v]) => v != null);
  if (!shown.length) return "Pose: person barely visible.";
  const vis = Math.round((lm.reduce((s, p) => s + (p.visibility ?? 0), 0) / lm.length) * 100);
  return `Pose (deg): ${shown.map(([k, v]) => `${k} ${v}`).join(", ")}; trunkLean 0 = upright; visibility ${vis}%.`;
}

// ---------------------------------------------------------------- video element helpers
export function loadVideo(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onloadedmetadata = () => resolve({ video: v, url });
    v.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that video. Try a normal MP4 or MOV."));
    };
    v.src = url;
  });
}

function seek(video, t) {
  return new Promise((resolve) => {
    const done = () => {
      video.removeEventListener("seeked", done);
      resolve();
    };
    video.addEventListener("seeked", done);
    video.currentTime = t;
    setTimeout(done, 3000);
  });
}

/** Mean absolute pixel difference between consecutive tiny greyscale samples. */
async function motionProfile(video, times) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 36;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  let prev = null;
  const diffs = [];
  for (const t of times) {
    await seek(video, t);
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    if (prev) {
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]);
      diffs.push(s);
    }
    prev = d;
  }
  return diffs;
}

function safeDetect(pose, video) {
  try {
    return pose ? pose.detect(video) : null;
  } catch {
    return null;
  }
}

/**
 * Seek through the clip and return [{t, image (JPEG data URL), summary}].
 * onProgress(done, total) is called after every frame.
 */
export async function extractFrames(video, { onProgress, getPose } = {}) {
  const duration = video.duration;
  let times = frameTimes(duration);
  try {
    const probe = frameTimes(duration, 24);
    const diffs = await motionProfile(video, probe);
    const k = peakIndex(diffs);
    if (k >= 0) times = mergeTimes(times, (probe[k] + probe[k + 1]) / 2, duration);
  } catch {
    // motion detection is a bonus only
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(video.videoWidth * scale));
  c.height = Math.max(2, Math.round(video.videoHeight * scale));
  const ctx = c.getContext("2d");
  let pose = null;
  try {
    pose = getPose ? await getPose() : null;
  } catch (err) {
    console.warn("[coach] pose unavailable", err);
  }
  const frames = [];
  for (const t of times) {
    await seek(video, t);
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const lm = safeDetect(pose, video);
    frames.push({ t, image: c.toDataURL("image/jpeg", 0.72), summary: pose ? summarizeFrame(lm) : "Pose: not measured.", angles: lm ? jointAngles(lm) : null, person: Boolean(lm) });
    onProgress?.(frames.length, times.length);
  }
  return frames;
}
