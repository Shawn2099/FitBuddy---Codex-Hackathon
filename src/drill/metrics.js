// Pure live metrics for the Live drill: reps, pace, balance and per-drill form cues from MediaPipe landmarks.
// No DOM, no timers: feed `step(t, landmarks)` once per camera frame (t in ms) and read events / snapshots.
// Counting is forgiving (loose thresholds, hysteresis, a minimum gap) in the spirit of src/reps/exercises.js.
import { LM, angleDeg, distance, midpoint, visible } from "../pose/geometry.js";

const PACE_WINDOW_MS = 15000;
const BALANCE_WINDOW_MS = 2000;
const BALANCE_EVERY_MS = 250;
const CUE_COOLDOWN_MS = 6000;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const std = (xs) => {
  const m = mean(xs);
  return m === null ? 0 : Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};
const round = (v, d = 0) => (v === null || v === undefined ? null : Math.round(v * 10 ** d) / 10 ** d);

/** Torso length (shoulder middle to hip middle), the unit all distances are measured in. Null if not visible. */
export function bodyScale(l) {
  if (!l || !visible(l, [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_HIP, LM.RIGHT_HIP], 0.4)) return null;
  const s = distance(midpoint(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]), midpoint(l[LM.LEFT_HIP], l[LM.RIGHT_HIP]));
  return s > 0.04 ? s : null;
}

/** Torso lean from vertical in degrees (signed). */
export function trunkLean(l) {
  const sh = midpoint(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
  const hip = midpoint(l[LM.LEFT_HIP], l[LM.RIGHT_HIP]);
  return (Math.atan2(sh.x - hip.x, hip.y - sh.y) * 180) / Math.PI;
}

/**
 * Balance 0..100 from recent samples [{lean, x}] (x = hip x in torso units).
 * Moving drills only judge the trunk wobble; still drills (hold, landing) also judge hip sway.
 */
export function balanceScore(samples, { still = false } = {}) {
  if (samples.length < 4) return null;
  const leanStd = std(samples.map((s) => s.lean));
  const swayStd = still ? std(samples.map((s) => s.x)) : 0;
  return Math.round(clamp(100 - 5 * leanStd - 150 * swayStd, 0, 100));
}

/** Which body parts must be visible. Returns a friendly message, or null when the framing is fine. */
export function framingIssue(drill, l) {
  if (!l) return "Step into the picture so I can see you";
  const upper = [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, LM.LEFT_ELBOW, LM.RIGHT_ELBOW, LM.LEFT_WRIST, LM.RIGHT_WRIST];
  if (!visible(l, upper, 0.4)) return "Show me your arms and shoulders";
  if (drill.needs === "body" && !visible(l, [LM.LEFT_HIP, LM.RIGHT_HIP, LM.LEFT_KNEE, LM.RIGHT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE], 0.4)) {
    return "Step back so I see your whole body, head to feet";
  }
  return null;
}

/** Count a rising crossing with hysteresis: true once when value goes above `hi`, re-armed below `lo`. */
class Trigger {
  constructor(hi, lo, gapMs = 0) {
    this.hi = hi;
    this.lo = lo;
    this.gapMs = gapMs;
    this.on = false;
    this.lastAt = -Infinity;
  }
  /** @returns {"up"|"down"|null} edge that just happened */
  update(v, t) {
    if (v === null || v === undefined) return null;
    if (!this.on && v > this.hi && t - this.lastAt >= this.gapMs) {
      this.on = true;
      this.lastAt = t;
      return "up";
    }
    if (this.on && v < this.lo) {
      this.on = false;
      return "down";
    }
    return null;
  }
}

const kneeAngles = (l) => {
  const ok = (h, k, a) => (visible(l, [h, k, a], 0.4) ? angleDeg(l[h], l[k], l[a]) : null);
  return [ok(LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE), ok(LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE)];
};
const minOf = (xs) => {
  const v = xs.filter((x) => x !== null);
  return v.length ? Math.min(...v) : null;
};

export class DrillTracker {
  /** @param {{id:string, kind:string, seconds:number}} drill */
  constructor(drill) {
    this.drill = drill;
    this.reps = 0;
    this.badReps = 0;
    this.repTimes = [];
    this.bestPace = 0;
    this.startT = null;
    this.lastT = 0;
    this.seen = false;
    this.balanceSamples = [];
    this.balanceSum = 0;
    this.balanceN = 0;
    this.lastBalanceAt = -Infinity;
    this.balanceNow = null;
    this.cue = null;
    this.cueAt = -Infinity;
    this.stats = { depths: [], recoveries: [], elbows: [], knees: [], heads: [], kneeLifts: [], holdMs: 0, inPosMs: 0 };
    this.last = {}; // last measurement per metric, for the live text
    this.s = {}; // per-kind working state
    this.trig = {};
    this.badSince = null;
  }

  get elapsedMs() {
    return this.startT === null ? 0 : this.lastT - this.startT;
  }

  /** Feed one frame. Returns events: {type:"rep"|"detail"|"fault"|"lost", ...}. */
  step(t, l) {
    const events = [];
    this.startT ??= t;
    const dt = this.lastT ? Math.min(250, t - this.lastT) : 0;
    this.lastT = t;
    const scale = bodyScale(l);
    if (!scale) {
      if (this.seen && t - (this.lostFrom ??= t) > 2000 && !this.lostSent) {
        this.lostSent = true;
        events.push({ type: "lost" });
      }
      return events;
    }
    this.lostFrom = null;
    this.lostSent = false;
    this.seen = true;

    this.sampleBalance(t, l, scale);
    const handler = this[`frame_${this.drill.kind}`];
    if (handler) handler.call(this, t, dt, l, scale, events);
    return events;
  }

  sampleBalance(t, l, scale) {
    const hip = midpoint(l[LM.LEFT_HIP], l[LM.RIGHT_HIP]);
    this.balanceSamples.push({ t, lean: trunkLean(l), x: hip.x / scale });
    while (this.balanceSamples.length && t - this.balanceSamples[0].t > BALANCE_WINDOW_MS) this.balanceSamples.shift();
    if (t - this.lastBalanceAt < BALANCE_EVERY_MS) return;
    this.lastBalanceAt = t;
    const b = balanceScore(this.balanceSamples, { still: this.drill.kind === "ready" || this.drill.kind === "squatjump" });
    if (b === null) return;
    this.balanceNow = b;
    this.balanceSum += b;
    this.balanceN++;
  }

  addRep(t, events, extra = {}) {
    this.reps++;
    this.repTimes.push(t);
    events.push({ type: "rep", count: this.reps, ...extra });
    const pace = this.pace();
    if (this.elapsedMs >= 8000 && pace > this.bestPace) this.bestPace = pace;
  }

  /** The last counted rep turned out to have a form fault. */
  markBad(t, events, cue) {
    this.badReps = Math.min(this.reps, this.badReps + 1);
    this.fault(t, events, cue);
  }

  fault(t, events, cue) {
    this.cue = cue;
    if (t - this.cueAt < CUE_COOLDOWN_MS) return;
    this.cueAt = t;
    events.push({ type: "fault", cue });
  }

  /** Reps (or steps) per minute over the last 15 s; early on, over the time so far (at least 5 s). */
  pace(t = this.lastT) {
    const elapsed = Math.max(5000, Math.min(PACE_WINDOW_MS, this.elapsedMs));
    const n = this.repTimes.filter((x) => t - x <= PACE_WINDOW_MS).length;
    return Math.round((n / elapsed) * 60000);
  }

  // ---- Badminton shadow footwork: lunges out, recovery back to centre ----
  frame_footwork(t, dt, l, scale, events) {
    const s = this.s;
    const [kl, kr] = kneeAngles(l);
    const lead = minOf([kl, kr]);
    const hipX = midpoint(l[LM.LEFT_HIP], l[LM.RIGHT_HIP]).x;
    s.centre ??= hipX;
    if (lead === null) return;
    const inBand = Math.abs(hipX - s.centre) < 0.4 * scale;
    this.last.lunge = s.active ? Math.min(s.minAng ?? 180, lead) : this.last.lunge;
    if (!s.active) {
      if (lead > 150) s.centre += (hipX - s.centre) * clamp(dt / 6000, 0, 1); // follow slow drift
      if (lead < 140 && t - (s.lastEnd ?? -Infinity) > 250) {
        s.active = true;
        s.minAng = lead;
        s.bottomAt = t;
      }
    } else {
      s.minAng = Math.min(s.minAng, lead);
      if (lead > 155) {
        s.active = false;
        s.lastEnd = t;
        const depth = Math.round(s.minAng);
        this.stats.depths.push(depth);
        this.last.depth = depth;
        this.addRep(t, events, { depth });
        s.pending = { bottom: s.bottomAt, until: t + 3000 };
        if (depth > 125) this.markBad(t, events, "Sink lower into the lunge");
      }
    }
    if (s.pending && !s.active && (inBand || t > s.pending.until)) {
      const ms = Math.min(3000, t - s.pending.bottom);
      s.pending = null;
      this.stats.recoveries.push(ms);
      this.last.recovery = round(ms / 1000, 1);
      events.push({ type: "detail", recovery: this.last.recovery });
      if (ms > 1500) this.fault(t, events, "Push back to centre faster");
    }
  }

  // ---- Badminton overhead swing: wrist above shoulder, elbow height at the top ----
  frame_swing(t, dt, l, scale, events) {
    const s = this.s;
    const arm = (sh, el, wr) => (visible(l, [sh, el, wr], 0.4) ? { wrist: (l[sh].y - l[wr].y) / scale, elbow: (l[sh].y - l[el].y) / scale } : null);
    const arms = [arm(LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST), arm(LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST)].filter(Boolean);
    if (!arms.length) return;
    const best = arms.reduce((a, b) => (b.wrist > a.wrist ? b : a));
    this.trig.up ??= new Trigger(0.35, 0.05, 350);
    const edge = this.trig.up.update(best.wrist, t);
    if (edge === "up") {
      s.peakElbow = best.elbow;
      this.addRep(t, events);
    } else if (this.trig.up.on) {
      s.peakElbow = Math.max(s.peakElbow ?? -9, best.elbow);
    }
    if (edge === "down" && s.peakElbow !== undefined) {
      const e = round(s.peakElbow, 2);
      this.stats.elbows.push(e);
      this.last.elbow = e;
      events.push({ type: "detail", elbow: e });
      if (e < 0.1) this.markBad(t, events, "Lift the elbow higher at the top");
      s.peakElbow = undefined;
    }
  }

  // ---- Cricket shadow drive: hands travel across the body, front knee bends, head over front foot ----
  frame_drive(t, dt, l, scale, events) {
    const s = this.s;
    if (!visible(l, [LM.LEFT_WRIST, LM.RIGHT_WRIST], 0.4)) return;
    const hip = midpoint(l[LM.LEFT_HIP], l[LM.RIGHT_HIP]);
    const hands = midpoint(l[LM.LEFT_WRIST], l[LM.RIGHT_WRIST]);
    const reach = Math.abs(hands.x - hip.x) / scale;
    const [kl, kr] = kneeAngles(l);
    const knee = minOf([kl, kr]);
    this.trig.swing ??= new Trigger(0.6, 0.3, 500);
    const edge = this.trig.swing.update(reach, t);
    if (edge === "up") {
      s.minKnee = 181;
      s.head = null;
      this.addRep(t, events);
    }
    if (this.trig.swing.on) {
      if (knee !== null && knee < s.minKnee) {
        s.minKnee = knee;
        const frontAnkle = kl !== null && (kr === null || kl <= kr) ? LM.LEFT_ANKLE : LM.RIGHT_ANKLE;
        if (visible(l, [LM.NOSE, frontAnkle], 0.4)) s.head = Math.abs(l[LM.NOSE].x - l[frontAnkle].x) / scale;
      }
    } else if (edge === "down") {
      const k = Math.min(180, Math.round(s.minKnee));
      this.stats.knees.push(k);
      this.last.knee = k;
      const detail = { type: "detail", knee: k };
      let cue = null;
      if (s.head != null) {
        const h = round(s.head, 2);
        this.stats.heads.push(h);
        this.last.head = h;
        detail.head = h;
        if (h > 0.45) cue = "Head over the front foot";
      }
      if (k > 155) cue = "Bend the front knee more";
      events.push(detail);
      if (cue) this.markBad(t, events, cue);
    }
  }

  // ---- Football high knees / quick feet: steps per minute and knee lift ----
  frame_quickfeet(t, dt, l, scale, events) {
    const s = this.s;
    s.legs ??= { L: { up: false, peak: 0, at: -Infinity }, R: { up: false, peak: 0, at: -Infinity } };
    const sides = [
      ["L", LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE, LM.RIGHT_ANKLE],
      ["R", LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE, LM.LEFT_ANKLE],
    ];
    for (const [side, hip, knee, ankle, other] of sides) {
      if (!visible(l, [hip, knee, ankle, other], 0.35)) continue;
      const leg = s.legs[side];
      const kneeLift = 0.8 - (l[knee].y - l[hip].y) / scale; // 0 standing, ~0.6+ with the knee at hip height
      const ankleLift = (l[other].y - l[ankle].y) / scale;
      const upNow = kneeLift > 0.25 || ankleLift > 0.12;
      const downNow = kneeLift < 0.1 && ankleLift < 0.05;
      if (!leg.up && upNow && t - leg.at > 180) {
        leg.up = true;
        leg.at = t;
        leg.peak = kneeLift;
        this.addRep(t, events);
      } else if (leg.up) {
        leg.peak = Math.max(leg.peak, kneeLift);
        if (downNow) {
          leg.up = false;
          this.stats.kneeLifts.push(round(leg.peak, 2));
          this.last.lift = round(leg.peak, 2);
        }
      }
    }
    if (this.elapsedMs > 12000 && this.reps > 5 && this.pace() < 90) this.fault(t, events, "Quicker feet, stay light");
    else if (this.stats.kneeLifts.length > 6 && mean(this.stats.kneeLifts.slice(-6)) < 0.3) this.fault(t, events, "Drive the knees higher");
  }

  // ---- Football squat-jump: hips leave the floor line; squat depth before the jump ----
  frame_squatjump(t, dt, l, scale, events) {
    const s = this.s;
    const hipY = midpoint(l[LM.LEFT_HIP], l[LM.RIGHT_HIP]).y;
    s.base ??= hipY;
    const [kl, kr] = kneeAngles(l);
    const knee = minOf([kl, kr]);
    if (knee !== null) s.minKnee = Math.min(s.minKnee ?? 180, knee);
    const up = (s.base - hipY) / scale;
    this.trig.jump ??= new Trigger(0.12, 0.04, 500);
    const edge = this.trig.jump.update(up, t);
    if (edge === "up") {
      const depth = Math.round(s.minKnee ?? 180);
      this.stats.depths.push(depth);
      this.last.depth = depth;
      this.addRep(t, events, { depth });
      s.minKnee = undefined;
      if (depth > 130) this.markBad(t, events, "Sit lower before you jump");
    }
    if (!this.trig.jump.on) s.base += (hipY - s.base) * clamp(dt / 4000, 0, 1);
  }

  // ---- Any sport, ready position: stance width + knee bend, count 5 s holds ----
  frame_ready(t, dt, l, scale, events) {
    const s = this.s;
    if (!visible(l, [LM.LEFT_ANKLE, LM.RIGHT_ANKLE, LM.LEFT_KNEE, LM.RIGHT_KNEE], 0.4)) return;
    const sw = distance(l[LM.LEFT_SHOULDER], l[LM.RIGHT_SHOULDER]);
    const stance = sw > 0 ? Math.abs(l[LM.LEFT_ANKLE].x - l[LM.RIGHT_ANKLE].x) / sw : 0;
    const [kl, kr] = kneeAngles(l);
    const bend = mean([kl, kr].filter((x) => x !== null));
    this.last.stance = round(stance, 1);
    this.last.knee = Math.round(bend);
    let issue = null;
    if (stance < 1.0) issue = "Feet wider than your shoulders";
    else if (stance > 2.6) issue = "Feet a little closer, shoulder-width plus";
    else if (bend > 165) issue = "Bend the knees, weight on your toes";
    else if (bend < 100) issue = "Come up a little, not a full squat";
    const good = issue === null;
    this.stats.holdMs += dt;
    if (good) {
      this.stats.inPosMs += dt;
      s.heldMs = (s.heldMs ?? 0) + dt;
      this.stats.knees.push(Math.round(bend));
      this.stats.heads.push(round(stance, 1));
      this.badSince = null;
      if (s.heldMs >= 5000) {
        s.heldMs = 0;
        this.addRep(t, events);
      }
    } else {
      s.heldMs = 0;
      this.badSince ??= t;
      if (t - this.badSince > 1500) this.fault(t, events, issue);
    }
    if (good) this.cue = null;
  }

  /** Percent of time in position, for the hold drill (shown as the pace). */
  paceValue() {
    if (this.drill.kind === "ready") return this.stats.holdMs ? Math.round((this.stats.inPosMs / this.stats.holdMs) * 100) : 0;
    return this.pace();
  }

  balance() {
    return this.balanceN ? Math.round(this.balanceSum / this.balanceN) : null;
  }

  snapshot() {
    return {
      reps: this.reps,
      pace: this.paceValue(),
      bestPace: this.drill.kind === "ready" ? this.paceValue() : this.bestPace,
      balance: this.balanceNow,
      avgBalance: this.balance(),
      cue: this.cue,
      seen: this.seen,
    };
  }

  /** Compact text for the voice coach, e.g. "rep 6 · pace 24/min · lunge 128° · recovery 0.9 s · balance 82". */
  coachLine() {
    const k = this.drill.kind;
    const bits = [`${this.drill.repLabel} ${this.reps}`, `pace ${this.paceValue()}${this.drill.paceUnit}`];
    const L = this.last;
    if (k === "footwork") {
      if (L.depth) bits.push(`last lunge knee angle ${L.depth}°`);
      if (L.recovery !== undefined) bits.push(`recovery ${L.recovery} s`);
    } else if (k === "swing" && L.elbow !== undefined) bits.push(`elbow ${L.elbow >= 0.1 ? "high" : "low"} at the top`);
    else if (k === "drive") {
      if (L.knee) bits.push(`front knee ${L.knee}°`);
      if (L.head !== undefined) bits.push(`head ${L.head > 0.45 ? "off" : "over"} the front foot`);
    } else if (k === "quickfeet" && L.lift !== undefined) bits.push(`knee lift ${L.lift >= 0.3 ? "good" : "low"}`);
    else if (k === "squatjump" && L.depth) bits.push(`squat knee angle ${L.depth}°`);
    else if (k === "ready" && L.stance !== undefined) bits.push(`stance ${L.stance}x shoulders, knees ${L.knee}°`);
    if (this.balanceNow !== null) bits.push(`balance ${this.balanceNow}`);
    if (this.cue) bits.push(`issue: ${this.cue}`);
    return bits.join(" · ");
  }

  /** End-of-drill summary: totals plus exactly 3 deterministic fixes. */
  summary() {
    const st = this.stats;
    const k = this.drill.kind;
    const cand = [];
    const add = (severity, title, tip) => cand.push({ severity, title, tip });
    const avgDepth = mean(st.depths);
    if (k === "footwork") {
      if (avgDepth !== null && avgDepth > 125) add(avgDepth - 125, "Go deeper in the lunge", `Your lunge knee averaged ${Math.round(avgDepth)}°. Aim for about 110° to 120°: sit into the front leg.`);
      const rec = mean(st.recoveries);
      if (rec !== null && rec > 1300) add((rec - 1300) / 100, "Recover to centre faster", `Back to centre took ${round(rec / 1000, 1)} s on average. Push off the front foot and take a small split step.`);
    } else if (k === "swing") {
      const e = mean(st.elbows);
      if (e !== null && e < 0.2) add(0.2 - e + 5, "Lift the elbow at the top", "Lead the swing with a high elbow, above shoulder height, then snap the wrist.");
    } else if (k === "drive") {
      const kn = mean(st.knees);
      if (kn !== null && kn > 150) add(kn - 150, "Bend the front knee", `Front knee averaged ${Math.round(kn)}°. Bend it toward 135° as you step into the drive.`);
      const h = mean(st.heads);
      if (h !== null && h > 0.4) add((h - 0.4) * 40, "Head over the front foot", "Let the nose land above the front toe so the weight goes forward, not back.");
    } else if (k === "quickfeet") {
      if (this.bestPace && this.bestPace < 110) add(110 - this.bestPace, "Quicker, lighter feet", "Short, fast steps on the balls of your feet. Think hot floor.");
      const lift = mean(st.kneeLifts);
      if (lift !== null && lift < 0.3) add(8, "Drive the knees higher", "Bring the knee up to hip height on each step, arms pumping.");
    } else if (k === "squatjump") {
      if (avgDepth !== null && avgDepth > 130) add(avgDepth - 130, "Sit lower before the jump", `Squat knee averaged ${Math.round(avgDepth)}°. Sit back to about 110° so the jump has power.`);
    } else if (k === "ready") {
      const inPos = this.paceValue();
      if (inPos < 70) add(70 - inPos + 5, "Hold the ready stance longer", `You were in position ${inPos}% of the time. Feet wider than shoulders, knees soft, weight on toes.`);
    }
    const bal = this.balance();
    if (bal !== null && bal < 80) add(80 - bal, "Stay steadier through the middle", `Balance was ${bal}/100. Keep the chest tall and the core tight; do not let the shoulders swing.`);
    if (this.reps > 0 && this.badReps / this.reps > 0.4) add(5, "Slow down for clean reps", `${this.badReps} of ${this.reps} reps had a form note. A calmer pace beats a frantic one.`);
    const pool = [
      { title: "Breathe out on the effort", tip: "Exhale on the hard part of every rep; it keeps you loose and steady." },
      { title: "Warm up first", tip: "Two minutes of easy jogging and arm circles before a hard drill saves your knees." },
      { title: "Repeat it tomorrow", tip: "Short daily drills build the habit faster than one long session." },
    ];
    const fixes = cand.sort((a, b) => b.severity - a.severity).map(({ title, tip }) => ({ title, tip }));
    for (const p of pool) if (fixes.length < 3) fixes.push(p);
    return {
      reps: this.reps,
      cleanReps: Math.max(0, this.reps - this.badReps),
      bestPace: this.drill.kind === "ready" ? this.paceValue() : this.bestPace,
      pace: this.paceValue(),
      balance: bal ?? 0,
      fixes: fixes.slice(0, 3),
    };
  }
}
