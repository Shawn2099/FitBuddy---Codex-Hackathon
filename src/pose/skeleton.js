// Draws the pose skeleton over the video: green joints when fine, red on the joint with a form issue,
// a pulse ring on every counted rep. Desk mode hides the legs (they are under the desk).
import { CONNECTIONS } from "./estimator.js";

const UPPER_ONLY = new Set([0, 7, 8, 11, 12, 13, 14, 15, 16]);
const GOOD = "#2ecc71";
const BAD = "#ff5a5f";
const LINE = "rgba(255,255,255,0.85)";

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object[]|null} landmarks
 * @param {{badJoint?: number|null, pulse?: number, upperOnly?: boolean}} opts pulse: 0..1 rep animation progress
 */
export function drawSkeleton(ctx, landmarks, { badJoint = null, pulse = 0, upperOnly = false } = {}) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  if (!landmarks) return;
  const show = (i) => (landmarks[i]?.visibility ?? 0) >= 0.45 && (!upperOnly || UPPER_ONLY.has(i));
  const r = Math.max(6, w / 90);

  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.9;
  ctx.strokeStyle = LINE;
  for (const { start, end } of CONNECTIONS) {
    if (!show(start) || !show(end)) continue;
    if (start < 11 && end < 11) continue; // skip the face mesh lines
    ctx.beginPath();
    ctx.moveTo(landmarks[start].x * w, landmarks[start].y * h);
    ctx.lineTo(landmarks[end].x * w, landmarks[end].y * h);
    ctx.stroke();
  }
  landmarks.forEach((lm, i) => {
    if (!show(i) || (i > 0 && i < 11 && i !== 7 && i !== 8)) return;
    const bad = i === badJoint;
    ctx.beginPath();
    ctx.arc(lm.x * w, lm.y * h, bad ? r * 1.6 : r, 0, Math.PI * 2);
    ctx.fillStyle = bad ? BAD : GOOD;
    ctx.shadowColor = bad ? BAD : GOOD;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;
    if (pulse > 0 && !bad) {
      ctx.beginPath();
      ctx.arc(lm.x * w, lm.y * h, r + pulse * r * 3, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(46,204,113,${1 - pulse})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineWidth = r * 0.9;
      ctx.strokeStyle = LINE;
    }
  });
}
