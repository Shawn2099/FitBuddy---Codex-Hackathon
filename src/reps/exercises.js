// Exercise catalogue. Desk exercises are original FitBuddy metrics for a front-facing laptop webcam
// (upper body only). Home thresholds follow montasim/repstate (MIT) and the PRD form table.
import { LM, angleDeg, distance, lineTiltDeg, midpoint, visible } from "../pose/geometry.js";

const UPPER = [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER];
const EARS = [LM.LEFT_EAR, LM.RIGHT_EAR];
const ELBOWS = [LM.LEFT_ELBOW, LM.RIGHT_ELBOW];

function shoulderWidth(l) {
  return distance(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
}

/** Vertical ear-to-shoulder gap in shoulder widths. Shrinks when you shrug. */
function earShoulderGap(l) {
  const sh = midpoint(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
  const ear = midpoint(l[LM.LEFT_EAR], l[LM.RIGHT_EAR]);
  const sw = shoulderWidth(l);
  return sw > 0 ? (sh.y - ear.y) / sw : null;
}

/** Shoulder width over the nose-to-shoulder height: shrinks when the torso turns. */
function elbowSpread(l) {
  const sw = shoulderWidth(l);
  return sw > 0 ? Math.abs(l[LM.LEFT_ELBOW].x - l[LM.RIGHT_ELBOW].x) / sw : null;
}

/** Signed tilt of the ear line relative to the shoulder line, degrees. */
// Head roll for neck tilts. Ears are often hidden by hair or a headset, so fall back to the eye line,
// and accept lower visibility than the body checks (the head is close to the laptop camera).
const EYES = [LM.LEFT_EYE, LM.RIGHT_EYE];
function headRoll(l) {
  if (!visible(l, UPPER, 0.4)) return null;
  const shoulders = lineTiltDeg(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
  if (visible(l, EARS, 0.3)) return lineTiltDeg(l[LM.LEFT_EAR], l[LM.RIGHT_EAR]) - shoulders;
  if (visible(l, EYES, 0.3)) return lineTiltDeg(l[LM.LEFT_EYE], l[LM.RIGHT_EYE]) - shoulders;
  return null;
}

function sideAngle(l, triples, minVis) {
  let best = null;
  for (const [a, b, c] of triples) {
    if (!visible(l, [a, b, c], minVis)) continue;
    const ang = angleDeg(l[a], l[b], l[c]);
    if (best === null || ang < best) best = ang;
  }
  return best;
}

/** The side (LEFT/RIGHT) whose shoulder, hip and knee are on average most visible. */
function visibleSide(l, parts, minVis) {
  let best = null;
  let bestVis = -1;
  for (const side of ["LEFT", "RIGHT"]) {
    const ids = parts.map((p) => LM[`${side}_${p}`]);
    if (!visible(l, ids, minVis)) continue;
    const avg = ids.reduce((s, i) => s + l[i].visibility, 0) / ids.length;
    if (avg > bestVis) {
      bestVis = avg;
      best = side;
    }
  }
  return best;
}

/** Hip angle (shoulder-hip-knee) on the more visible side, degrees. */
function hipAngle(l) {
  const side = visibleSide(l, ["SHOULDER", "HIP", "KNEE"], 0.6);
  if (!side) return null;
  return angleDeg(l[LM[`${side}_SHOULDER`]], l[LM[`${side}_HIP`]], l[LM[`${side}_KNEE`]]);
}

/**
 * How far the hips sit above the knees, in torso lengths, averaged over the visible sides.
 * Seated: thigh is level (or foreshortened toward the camera), so near 0. Standing: about 0.8-1.
 * Uses vertical positions only, so it works side-on or front-on.
 */
function hipAboveKnee(l) {
  let sum = 0;
  let n = 0;
  for (const side of ["LEFT", "RIGHT"]) {
    const ids = [LM[`${side}_SHOULDER`], LM[`${side}_HIP`], LM[`${side}_KNEE`]];
    if (!visible(l, ids, 0.4)) continue;
    const torso = distance(l[ids[0]], l[ids[1]]);
    if (torso <= 0) continue;
    sum += (l[ids[2]].y - l[ids[1]].y) / torso;
    n++;
  }
  return n ? sum / n : null;
}

/** @type {Record<string, import('./engine.js').ExerciseDef & {label:string, mode:string, cue:string, icon:string, area:string[], unit:string}>} */
export const EXERCISES = {
  // ---------- Desk mode (laptop webcam, front view, seated) ----------
  shrug: {
    id: "shrug",
    label: "Shoulder shrugs",
    mode: "desk",
    icon: "expand_less",
    area: ["neck", "upperBack"],
    unit: "reps",
    cue: "Shrug higher, ears to shoulders",
    calibrate: (l) => (visible(l, [...UPPER, ...EARS]) ? { gap: earShoulderGap(l) } : null),
    // Fraction of the resting ear-shoulder gap that the shoulders rose.
    measure: (l, c) => {
      if (!c || !visible(l, [...UPPER, ...EARS])) return null;
      const gap = earShoulderGap(l);
      return gap === null || c.gap <= 0 ? null : 1 - gap / c.gap;
    },
    activeWhen: "above",
    activeAt: 0.08,
    restAt: 0.035,
    minDwellMs: 100,
  },
  armRaise: {
    id: "armRaise",
    label: "Overhead arm raises",
    mode: "desk",
    icon: "front_hand",
    area: ["upperBack", "shoulders"],
    unit: "reps",
    cue: "Reach up, elbows above shoulders",
    // Elbow height above the shoulder line, in shoulder widths (both arms).
    measure: (l) => {
      if (!visible(l, [...UPPER, ...ELBOWS], 0.4)) return null;
      const sw = shoulderWidth(l);
      if (sw <= 0) return null;
      const shY = (l[LM.LEFT_SHOULDER].y + l[LM.RIGHT_SHOULDER].y) / 2;
      const elbowY = Math.max(l[LM.LEFT_ELBOW].y, l[LM.RIGHT_ELBOW].y); // the lower elbow must make it
      return (shY - elbowY) / sw;
    },
    activeWhen: "above",
    activeAt: -0.1,
    restAt: -0.4,
    minDwellMs: 100,
  },
  neckTilt: {
    id: "neckTilt",
    label: "Neck side tilts",
    mode: "desk",
    icon: "face",
    area: ["neck"],
    unit: "reps",
    cue: "Ear toward shoulder, slow",
    calibrate: (l) => {
      const roll = headRoll(l);
      return roll == null ? null : { roll };
    },
    measure: (l, c) => {
      const roll = c ? headRoll(l) : null;
      return roll == null ? null : Math.abs(roll - c.roll);
    },
    activeWhen: "above",
    activeAt: 4,
    restAt: 2,
    minDwellMs: 100,
  },
  sideBend: {
    id: "sideBend",
    label: "Seated side bends",
    mode: "desk",
    icon: "accessibility_new",
    area: ["lowerBack"],
    unit: "reps",
    cue: "Lean sideways, hips stay down",
    calibrate: (l) => (visible(l, UPPER) ? { tilt: lineTiltDeg(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]) } : null),
    measure: (l, c) =>
      c && visible(l, UPPER) ? Math.abs(lineTiltDeg(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]) - c.tilt) : null,
    activeWhen: "above",
    activeAt: 5,
    restAt: 2,
    minDwellMs: 120,
  },
  twist: {
    id: "twist",
    label: "Seated torso twists",
    mode: "desk",
    icon: "sync",
    area: ["lowerBack", "upperBack"],
    unit: "reps",
    cue: "Turn your chest, not just your head",
    // Shoulder width vs. the rest pose. (Dividing by neck height broke on a real webcam when the
    // user leaned in or looked down, so this uses raw width; leaning in only makes it negative.)
    calibrate: (l) => (visible(l, UPPER) ? { sw: shoulderWidth(l) } : null),
    measure: (l, c) => {
      if (!c || !visible(l, UPPER, 0.3) || c.sw <= 0) return null;
      return 1 - shoulderWidth(l) / c.sw;
    },
    activeWhen: "above",
    activeAt: 0.07,
    restAt: 0.03,
    minDwellMs: 120,
  },
  chestOpener: {
    id: "chestOpener",
    label: "Chest opener",
    mode: "desk",
    icon: "open_with",
    area: ["upperBack", "shoulders"],
    unit: "reps",
    cue: "Arms wide, squeeze shoulder blades",
    // Elbow spread (in shoulder widths) above the user's own rest spread. A real webcam test showed
    // rest at ~1.7 and wide elbows at ~2.0, so a fixed threshold never saw "rest".
    calibrate: (l) => (visible(l, [...UPPER, ...ELBOWS]) ? { spread: elbowSpread(l) } : null),
    measure: (l, c) => {
      if (!c || !visible(l, [...UPPER, ...ELBOWS], 0.4)) return null;
      const s = elbowSpread(l);
      return s === null ? null : s - c.spread;
    },
    activeWhen: "above",
    activeAt: 0.16,
    restAt: 0.1,
    minDwellMs: 100,
  },

  // Chair stand: needs hips and knees in view (laptop tilted back a little, or sit side-on). Gentle on knees.
  // Calibrates on the seated pose; counts a stand when the hips rise well above the knees, and again once you sit.
  sitToStand: {
    id: "sitToStand",
    label: "Chair stands",
    mode: "desk",
    icon: "chair",
    area: ["legs", "knees"],
    unit: "reps",
    cue: "Stand all the way up, then sit back slowly",
    calibrate: (l) => {
      const g = hipAboveKnee(l);
      return g === null ? null : { gap: g };
    },
    measure: (l, c) => {
      const g = hipAboveKnee(l);
      return c && g !== null ? g - c.gap : null;
    },
    activeWhen: "above",
    activeAt: 0.3,
    restAt: 0.13,
    minDwellMs: 150,
  },

  // ---------- Home mode (phone on the floor, side view, full body) ----------
  squat: {
    id: "squat",
    label: "Squats",
    mode: "home",
    icon: "airline_seat_legroom_normal",
    area: ["legs"],
    unit: "reps",
    cue: "Go lower, chest up",
    measure: (l) =>
      sideAngle(
        l,
        [
          [LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
          [LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
        ],
        0.6,
      ),
    activeWhen: "below",
    activeAt: 125,
    restAt: 145,
    minDwellMs: 120,
  },
  // Phone on the floor side-on, lying on the back with knees bent. Hip angle: ~130 lying, ~55 sat up.
  // Easy mode (user choice): a partial curl-up counts; still needs easing back down between reps.
  situp: {
    id: "situp",
    label: "Sit-ups",
    mode: "home",
    icon: "airline_seat_flat",
    area: ["core"],
    unit: "reps",
    cue: "Curl all the way up",
    measure: (l) => hipAngle(l),
    activeWhen: "below",
    activeAt: 95,
    restAt: 105,
    minDwellMs: 120,
  },
  pushup: {
    id: "pushup",
    label: "Push-ups",
    mode: "home",
    icon: "fitness_center",
    area: ["chest", "arms"],
    unit: "reps",
    cue: "Go lower, tight core",
    measure: (l) =>
      sideAngle(
        l,
        [
          [LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST],
          [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
        ],
        0.6,
      ),
    activeWhen: "below",
    activeAt: 115,
    restAt: 140,
    minDwellMs: 120,
  },
};

export const DESK_IDS = Object.values(EXERCISES)
  .filter((e) => e.mode === "desk")
  .map((e) => e.id);
export const HOME_IDS = Object.values(EXERCISES)
  .filter((e) => e.mode === "home")
  .map((e) => e.id);

/**
 * Form checks: return a short cue key when the current frame shows a known mistake, else null.
 * Only for home exercises (PRD form table); desk moves use the default cue when a rep stalls.
 */
export function formIssue(exerciseId, l) {
  if (!l) return null;
  if (exerciseId === "squat") {
    // Torso lean: shoulder-hip line more than 45 degrees from vertical.
    const side = visible(l, [LM.LEFT_SHOULDER, LM.LEFT_HIP], 0.6) ? "LEFT" : "RIGHT";
    const sh = l[LM[`${side}_SHOULDER`]];
    const hip = l[LM[`${side}_HIP`]];
    if (!visible(l, [LM[`${side}_SHOULDER`], LM[`${side}_HIP`]], 0.6)) return null;
    const lean = Math.abs(Math.atan2(sh.x - hip.x, hip.y - sh.y) * (180 / Math.PI));
    if (lean > 45) return { joint: LM[`${side}_SHOULDER`], cue: "Chest up" };
    // Knees caving in: only judged front-on (ankles clearly apart) and once actually squatting.
    const ids = [LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE];
    if (visible(l, [...ids, LM.LEFT_HIP], 0.6)) {
      const ankleGap = Math.abs(l[LM.LEFT_ANKLE].x - l[LM.RIGHT_ANKLE].x);
      const kneeGap = Math.abs(l[LM.LEFT_KNEE].x - l[LM.RIGHT_KNEE].x);
      const bent = angleDeg(l[LM.LEFT_HIP], l[LM.LEFT_KNEE], l[LM.LEFT_ANKLE]) < 140;
      if (bent && ankleGap > 0.08 && kneeGap < ankleGap * 0.75) return { joint: LM.LEFT_KNEE, cue: "Knees out" };
    }
  }
  if (exerciseId === "situp") {
    const side = visibleSide(l, ["SHOULDER", "HIP", "KNEE"], 0.6);
    if (!side) return null;
    const sh = l[LM[`${side}_SHOULDER`]];
    const hip = l[LM[`${side}_HIP`]];
    const knee = l[LM[`${side}_KNEE`]];
    const ankleId = LM[`${side}_ANKLE`];
    const ankle = l[ankleId];
    // Yanking the neck: nose pushed well past the shoulder toward the knees while still mostly lying down.
    if (visible(l, [LM.NOSE], 0.6) && angleDeg(sh, hip, knee) > 100) {
      const toward = Math.sign(knee.x - hip.x);
      if (toward !== 0 && toward * (l[LM.NOSE].x - sh.x) > 0.06) {
        return { joint: LM.NOSE, cue: "Hands light, don't pull your neck" };
      }
    }
    // Feet lifting: ankle clearly above the knee.
    if (visible(l, [ankleId], 0.6) && ankle.y < knee.y - 0.03) return { joint: ankleId, cue: "Keep feet down" };
  }
  if (exerciseId === "pushup") {
    const side = visible(l, [LM.LEFT_SHOULDER, LM.LEFT_HIP, LM.LEFT_ANKLE], 0.6) ? "LEFT" : "RIGHT";
    const ids = [LM[`${side}_SHOULDER`], LM[`${side}_HIP`], LM[`${side}_ANKLE`]];
    if (!visible(l, ids, 0.6)) return null;
    const line = angleDeg(l[ids[0]], l[ids[1]], l[ids[2]]);
    if (line < 160) return { joint: ids[1], cue: "Tight core, hips in line" };
  }
  return null;
}
