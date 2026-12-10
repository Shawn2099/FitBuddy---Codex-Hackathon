// Plain geometry on MediaPipe pose landmarks ({x, y, z, visibility}, x/y normalised 0..1, y grows down).
// angleDeg adapted from montasim/repstate (MIT).

export const LM = {
  NOSE: 0,
  LEFT_EYE: 2,
  RIGHT_EYE: 5,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
};

const RAD_TO_DEG = 180 / Math.PI;

/** Angle at b between rays b->a and b->c, degrees 0..180. Zero-length rays give 0. */
export function angleDeg(a, b, c) {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const lenAb = Math.hypot(abx, aby);
  const lenCb = Math.hypot(cbx, cby);
  if (lenAb === 0 || lenCb === 0) return 0;
  const cos = (abx * cbx + aby * cby) / (lenAb * lenCb);
  return Math.acos(Math.min(1, Math.max(-1, cos))) * RAD_TO_DEG;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Tilt of the line a->b from horizontal, degrees in -90..90 (direction of the line does not matter). */
export function lineTiltDeg(a, b) {
  let deg = Math.atan2(b.y - a.y, b.x - a.x) * RAD_TO_DEG;
  if (deg > 90) deg -= 180;
  if (deg < -90) deg += 180;
  return deg;
}

export function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** True when every listed landmark exists with visibility >= threshold. */
export function visible(landmarks, indices, threshold = 0.5) {
  return indices.every((i) => (landmarks[i]?.visibility ?? 0) >= threshold);
}
