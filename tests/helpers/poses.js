// Synthetic MediaPipe-style landmark arrays for unit tests.
import { LM } from "../../src/pose/geometry.js";

const hidden = () => ({ x: 0, y: 0, z: 0, visibility: 0 });
const pt = (x, y) => ({ x, y, z: 0, visibility: 0.99 });

/** Seated, front-facing desk pose. Override any point via `patch` (keyed by LM name). */
export function deskPose(patch = {}) {
  const l = Array.from({ length: 33 }, hidden);
  const base = {
    NOSE: pt(0.5, 0.35),
    LEFT_EAR: pt(0.45, 0.36),
    RIGHT_EAR: pt(0.55, 0.36),
    LEFT_SHOULDER: pt(0.38, 0.55),
    RIGHT_SHOULDER: pt(0.62, 0.55),
    LEFT_ELBOW: pt(0.35, 0.75),
    RIGHT_ELBOW: pt(0.65, 0.75),
    LEFT_WRIST: pt(0.4, 0.9),
    RIGHT_WRIST: pt(0.6, 0.9),
  };
  for (const [name, p] of Object.entries({ ...base, ...patch })) l[LM[name]] = p;
  return l;
}

/** Side-on standing pose for squats with a given knee angle (degrees). */
export function squatPose(kneeDeg) {
  const l = Array.from({ length: 33 }, hidden);
  const knee = { x: 0.5, y: 0.7 };
  const ankle = { x: 0.5, y: 0.9 };
  const rad = (kneeDeg * Math.PI) / 180;
  // The shin points straight down from the knee; the thigh is rotated from it by the knee angle.
  const hip = { x: knee.x - 0.2 * Math.sin(rad), y: knee.y + 0.2 * Math.cos(rad) };
  for (const side of ["LEFT", "RIGHT"]) {
    l[LM[`${side}_KNEE`]] = pt(knee.x, knee.y);
    l[LM[`${side}_ANKLE`]] = pt(ankle.x, ankle.y);
    l[LM[`${side}_HIP`]] = pt(hip.x, hip.y);
    l[LM[`${side}_SHOULDER`]] = pt(hip.x, hip.y - 0.25);
  }
  return l;
}

/**
 * Side-on pose lying on the back, knees bent, feet on the floor (head to the left, knees to the right).
 * hipDeg is the shoulder-hip-knee angle: ~130 lying, ~55 sat up. Optional `patch` overrides points by LM name.
 */
export function situpPose(hipDeg, patch = {}) {
  const l = Array.from({ length: 33 }, hidden);
  const hip = { x: 0.4, y: 0.8 };
  const knee = { x: 0.55, y: 0.65 }; // thigh points up-right at -45 degrees on screen
  const ankle = { x: 0.7, y: 0.8 };
  const a = ((-45 - hipDeg) * Math.PI) / 180; // torso direction
  const sh = { x: hip.x + 0.25 * Math.cos(a), y: hip.y + 0.25 * Math.sin(a) };
  const nose = { x: sh.x + 0.1 * Math.cos(a), y: sh.y + 0.1 * Math.sin(a) };
  for (const side of ["LEFT", "RIGHT"]) {
    l[LM[`${side}_SHOULDER`]] = pt(sh.x, sh.y);
    l[LM[`${side}_HIP`]] = pt(hip.x, hip.y);
    l[LM[`${side}_KNEE`]] = pt(knee.x, knee.y);
    l[LM[`${side}_ANKLE`]] = pt(ankle.x, ankle.y);
  }
  l[LM.NOSE] = pt(nose.x, nose.y);
  for (const [name, p] of Object.entries(patch)) l[LM[name]] = p;
  return l;
}

/** Feed frames to an engine at 30 fps; returns all events. */
export function feed(engine, poses, startT = 0) {
  const events = [];
  poses.forEach((landmarks, i) => events.push(...engine.step({ t: startT + i * 33, landmarks })));
  return events;
}

export const repeat = (pose, n) => Array.from({ length: n }, () => pose);
