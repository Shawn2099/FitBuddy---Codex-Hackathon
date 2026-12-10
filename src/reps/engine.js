// Deterministic rep counter. Generalised from montasim/repstate's RepEngine (MIT):
// instead of a joint angle, every exercise supplies a scalar `measure`, an active threshold and a rest threshold.
// Time comes only from frame.t, so it is fully unit-testable with synthetic frames.

const LOST_AFTER_FRAMES = 5;
const RECOVER_AFTER_FRAMES = 3;
const EMA_ALPHA = 0.5;
export const CALIBRATION_FRAMES = 15;

/**
 * @typedef {object} ExerciseDef
 * @property {string} id
 * @property {(landmarks: object[], calib: object|null) => number|null} measure  null when key points are not visible
 * @property {'above'|'below'} activeWhen  whether the metric goes up or down during the effort phase
 * @property {number} activeAt  threshold to enter the effort phase
 * @property {number} restAt    threshold to count the rep on the way back
 * @property {number} [minDwellMs]  minimum time in the effort phase for a rep to count
 * @property {(landmarks: object[]) => object|null} [calibrate]  rest-pose sample; averaged over CALIBRATION_FRAMES
 */

export class RepEngine {
  /** @param {ExerciseDef} def */
  constructor(def) {
    this.def = def;
    this.reset();
  }

  reset() {
    this.state = this.def.calibrate ? "CALIBRATING" : "IDLE";
    this.count = 0;
    this.ema = null;
    this.calib = null;
    this.calibSamples = [];
    this.activeAt = null;
    this.lastRepAt = null;
    this.lowFrames = 0;
    this.goodFrames = 0;
  }

  snapshot() {
    return { state: this.state, count: this.count, value: this.ema, lastRepAt: this.lastRepAt };
  }

  /**
   * Advance by one frame.
   * @param {{t: number, landmarks: object[]|null}} frame
   * @returns {Array<object>} events: {type:'state'|'rep'|'warning'|'calibrated', ...}
   */
  step(frame) {
    const events = [];
    const { t } = frame;
    const lms = frame.landmarks;
    if (this.state === "UP") this.transition("READY", t, events);

    if (this.state === "CALIBRATING") {
      const sample = lms ? this.def.calibrate(lms) : null;
      if (sample) this.calibSamples.push(sample);
      if (this.calibSamples.length >= CALIBRATION_FRAMES) {
        this.calib = averageSamples(this.calibSamples);
        events.push({ type: "calibrated", calib: this.calib, t });
        this.transition("IDLE", t, events);
      }
      return events;
    }

    const raw = lms ? this.def.measure(lms, this.calib) : null;
    if (raw === null || !Number.isFinite(raw)) {
      this.onLowVisibility(t, events);
      return events;
    }
    this.lowFrames = 0;
    this.goodFrames++;
    this.ema = this.ema === null ? raw : EMA_ALPHA * raw + (1 - EMA_ALPHA) * this.ema;
    this.advance(this.ema, t, events);
    return events;
  }

  isActive(v) {
    return this.def.activeWhen === "above" ? v >= this.def.activeAt : v <= this.def.activeAt;
  }

  isRest(v) {
    return this.def.activeWhen === "above" ? v <= this.def.restAt : v >= this.def.restAt;
  }

  onLowVisibility(t, events) {
    this.lowFrames++;
    this.goodFrames = 0;
    if (this.state === "LOST" || this.lowFrames < LOST_AFTER_FRAMES) return;
    this.ema = null;
    this.activeAt = null;
    this.transition("LOST", t, events);
    events.push({ type: "warning", code: "low_visibility", t });
  }

  advance(v, t, events) {
    const minDwellMs = this.def.minDwellMs ?? 150;
    switch (this.state) {
      case "IDLE":
        if (this.isRest(v)) this.transition("READY", t, events);
        return;
      case "LOST":
        if (this.goodFrames >= RECOVER_AFTER_FRAMES && this.isRest(v)) this.transition("READY", t, events);
        return;
      case "READY":
        if (this.isActive(v)) {
          this.activeAt = t;
          this.transition("ACTIVE", t, events);
        }
        return;
      case "ACTIVE": {
        if (!this.isRest(v)) return;
        const dwell = t - (this.activeAt ?? t);
        this.activeAt = null;
        if (dwell < minDwellMs) {
          this.transition("READY", t, events);
          return;
        }
        this.count++;
        this.lastRepAt = t;
        this.transition("UP", t, events);
        events.push({ type: "rep", count: this.count, t, durationMs: dwell });
        return;
      }
      default:
        return;
    }
  }

  transition(to, t, events) {
    const from = this.state;
    if (from === to) return;
    this.state = to;
    events.push({ type: "state", from, to, t });
  }
}

function averageSamples(samples) {
  const out = {};
  for (const key of Object.keys(samples[0])) {
    out[key] = samples.reduce((sum, s) => sum + s[key], 0) / samples.length;
  }
  return out;
}
