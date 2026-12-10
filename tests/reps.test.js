import { describe, expect, it } from "vitest";
import { RepEngine, CALIBRATION_FRAMES } from "../src/reps/engine.js";
import { EXERCISES, formIssue } from "../src/reps/exercises.js";
import { angleDeg } from "../src/pose/geometry.js";
import { LM } from "../src/pose/geometry.js";
import { deskPose, squatPose, situpPose, feed, repeat } from "./helpers/poses.js";

const pt = (x, y) => ({ x, y, z: 0, visibility: 0.99 });
const reps = (events) => events.filter((e) => e.type === "rep").length;

/** rest pose, then n cycles of (active x10 frames, rest x10 frames) */
function cycles(rest, active, n, holdFrames = 10) {
  const out = repeat(rest, CALIBRATION_FRAMES + 5);
  for (let i = 0; i < n; i++) out.push(...repeat(active, holdFrames), ...repeat(rest, holdFrames));
  return out;
}

describe("RepEngine with shoulder shrugs", () => {
  const rest = deskPose();
  const shrugged = deskPose({ LEFT_SHOULDER: pt(0.38, 0.48), RIGHT_SHOULDER: pt(0.62, 0.48) });

  it("calibrates on the rest pose first", () => {
    const engine = new RepEngine(EXERCISES.shrug);
    const events = feed(engine, repeat(rest, CALIBRATION_FRAMES));
    expect(events.some((e) => e.type === "calibrated")).toBe(true);
    expect(engine.snapshot().state).toBe("IDLE");
  });

  it("counts 10 shrugs as 10", () => {
    const engine = new RepEngine(EXERCISES.shrug);
    expect(reps(feed(engine, cycles(rest, shrugged, 10)))).toBe(10);
  });

  it("ignores a flick shorter than the dwell time", () => {
    const engine = new RepEngine(EXERCISES.shrug);
    const frames = [...repeat(rest, CALIBRATION_FRAMES + 5), ...repeat(shrugged, 1), ...repeat(rest, 10)];
    expect(reps(feed(engine, frames))).toBe(0);
  });

  it("does not count a tiny twitch", () => {
    const engine = new RepEngine(EXERCISES.shrug);
    const tiny = deskPose({ LEFT_SHOULDER: pt(0.38, 0.545), RIGHT_SHOULDER: pt(0.62, 0.545) });
    expect(reps(feed(engine, cycles(rest, tiny, 5)))).toBe(0);
  });

  it("goes LOST when the body leaves the frame and recovers", () => {
    const engine = new RepEngine(EXERCISES.shrug);
    const gone = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0 }));
    const events = feed(engine, [...cycles(rest, shrugged, 2), ...repeat(gone, 8), ...repeat(rest, 5)]);
    expect(events.some((e) => e.type === "warning")).toBe(true);
    expect(engine.snapshot().state).toBe("READY");
    const more = feed(engine, [...repeat(shrugged, 10), ...repeat(rest, 10)], 100000);
    expect(reps(more)).toBe(1);
    expect(engine.snapshot().count).toBe(3);
  });

  it("treats a missing frame (no pose) as low visibility", () => {
    const engine = new RepEngine(EXERCISES.shrug);
    feed(engine, repeat(rest, CALIBRATION_FRAMES + 2));
    const events = feed(engine, repeat(null, 6), 5000);
    expect(events.some((e) => e.type === "warning")).toBe(true);
  });
});

describe("desk exercises", () => {
  it("arm raises: elbows above shoulders", () => {
    const engine = new RepEngine(EXERCISES.armRaise);
    const up = deskPose({ LEFT_ELBOW: pt(0.33, 0.4), RIGHT_ELBOW: pt(0.67, 0.4) });
    const oneArm = deskPose({ LEFT_ELBOW: pt(0.33, 0.4) });
    expect(reps(feed(engine, cycles(deskPose(), up, 6)))).toBe(6);
    const engine2 = new RepEngine(EXERCISES.armRaise);
    expect(reps(feed(engine2, cycles(deskPose(), oneArm, 3)))).toBe(0);
  });

  it("neck tilts: either side counts", () => {
    const engine = new RepEngine(EXERCISES.neckTilt);
    const left = deskPose({ LEFT_EAR: pt(0.45, 0.33), RIGHT_EAR: pt(0.55, 0.39) });
    const right = deskPose({ LEFT_EAR: pt(0.45, 0.39), RIGHT_EAR: pt(0.55, 0.33) });
    const frames = cycles(deskPose(), left, 3);
    for (let i = 0; i < 3; i++) frames.push(...repeat(right, 10), ...repeat(deskPose(), 10));
    expect(reps(feed(engine, frames))).toBe(6);
  });

  it("side bends: shoulder line tilts", () => {
    const engine = new RepEngine(EXERCISES.sideBend);
    const bend = deskPose({ LEFT_SHOULDER: pt(0.38, 0.5), RIGHT_SHOULDER: pt(0.62, 0.6) });
    expect(reps(feed(engine, cycles(deskPose(), bend, 4)))).toBe(4);
  });

  it("torso twists: shoulders look narrower", () => {
    const engine = new RepEngine(EXERCISES.twist);
    const twisted = deskPose({ LEFT_SHOULDER: pt(0.42, 0.55), RIGHT_SHOULDER: pt(0.58, 0.55) });
    expect(reps(feed(engine, cycles(deskPose(), twisted, 4)))).toBe(4);
  });

  it("chest opener: elbows spread wide", () => {
    const engine = new RepEngine(EXERCISES.chestOpener);
    const wide = deskPose({ LEFT_ELBOW: pt(0.25, 0.55), RIGHT_ELBOW: pt(0.75, 0.55) });
    expect(reps(feed(engine, cycles(deskPose(), wide, 5)))).toBe(5);
  });
});

describe("home exercises", () => {
  it("synthetic squat pose has the requested knee angle", () => {
    const l = squatPose(90);
    expect(angleDeg(l[LM.LEFT_HIP], l[LM.LEFT_KNEE], l[LM.LEFT_ANKLE])).toBeCloseTo(90, 0);
  });

  it("counts 10 squats as 10, shallow squats as 0", () => {
    const engine = new RepEngine(EXERCISES.squat);
    expect(reps(feed(engine, cycles(squatPose(175), squatPose(85), 10)))).toBe(10);
    const engine2 = new RepEngine(EXERCISES.squat);
    expect(reps(feed(engine2, cycles(squatPose(175), squatPose(135), 5)))).toBe(0);
  });

  it("flags a big forward lean on squats", () => {
    const l = squatPose(90);
    l[LM.LEFT_SHOULDER] = pt(l[LM.LEFT_HIP].x + 0.3, l[LM.LEFT_HIP].y - 0.15);
    expect(formIssue("squat", l)?.cue).toBe("Chest up");
    expect(formIssue("squat", squatPose(90))).toBeNull();
  });
});

describe("sit-ups", () => {
  it("synthetic sit-up pose has the requested hip angle", () => {
    const l = situpPose(60);
    const ang = angleDeg(l[LM.LEFT_SHOULDER], l[LM.LEFT_HIP], l[LM.LEFT_KNEE]);
    expect(ang).toBeGreaterThan(59.5);
    expect(ang).toBeLessThan(60.5);
  });

  it("counts 10 sit-ups as 10, partial crunches as 0", () => {
    const engine = new RepEngine(EXERCISES.situp);
    expect(reps(feed(engine, cycles(situpPose(135), situpPose(55), 10)))).toBe(10);
    const engine2 = new RepEngine(EXERCISES.situp);
    expect(reps(feed(engine2, cycles(situpPose(135), situpPose(95), 5)))).toBe(0);
  });

  it("no cue on clean frames, flags neck pulling and lifted feet", () => {
    expect(formIssue("situp", situpPose(130))).toBeNull();
    expect(formIssue("situp", situpPose(55))).toBeNull();
    const neck = situpPose(130, { NOSE: pt(0.45, 0.62) });
    expect(formIssue("situp", neck)?.cue).toBe("Hands light, don't pull your neck");
    expect(formIssue("situp", neck)?.joint).toBe(LM.NOSE);
    const feet = situpPose(130, { LEFT_ANKLE: pt(0.7, 0.55), RIGHT_ANKLE: pt(0.7, 0.55) });
    expect(formIssue("situp", feet)?.cue).toBe("Keep feet down");
  });
});

describe("squat knees-out cue", () => {
  const front = (kneeX) => {
    const l = squatPose(100);
    l[LM.LEFT_ANKLE] = pt(0.4, 0.9);
    l[LM.RIGHT_ANKLE] = pt(0.6, 0.9);
    l[LM.LEFT_KNEE] = pt(kneeX, 0.7);
    l[LM.RIGHT_KNEE] = pt(1 - kneeX, 0.7);
    return l;
  };
  it("flags knees collapsing inward front-on, not when tracking over the toes or side-on", () => {
    expect(formIssue("squat", front(0.48))?.cue).toBe("Knees out");
    expect(formIssue("squat", front(0.38))).toBeNull();
    expect(formIssue("squat", squatPose(90))).toBeNull();
  });
});

describe("RepEngine with chair stands (sit-to-stand)", () => {
  // Front or side view: shoulders, hips and knees. Seated the hips are level with the knees; standing they are well above.
  function chairPose(hipY, kneeY, shoulderY = 0.3) {
    const l = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0 }));
    for (const side of ["LEFT", "RIGHT"]) {
      const x = side === "LEFT" ? 0.42 : 0.58;
      l[LM[`${side}_SHOULDER`]] = pt(x, shoulderY);
      l[LM[`${side}_HIP`]] = pt(x, hipY);
      l[LM[`${side}_KNEE`]] = pt(x, kneeY);
    }
    return l;
  }
  const seated = chairPose(0.62, 0.66);
  const standing = chairPose(0.5, 0.82, 0.18);

  it("is a desk exercise", () => {
    expect(EXERCISES.sitToStand.mode).toBe("desk");
  });

  it("counts 5 stand-ups as 5", () => {
    const engine = new RepEngine(EXERCISES.sitToStand);
    expect(reps(feed(engine, cycles(seated, standing, 5)))).toBe(5);
  });

  it("does not count a half stand (butt lifted only)", () => {
    const engine = new RepEngine(EXERCISES.sitToStand);
    const half = chairPose(0.58, 0.68);
    expect(reps(feed(engine, cycles(seated, half, 4)))).toBe(0);
  });

  it("works when only one side is visible (side-on)", () => {
    const engine = new RepEngine(EXERCISES.sitToStand);
    const oneSide = (p) => {
      const q = p.slice();
      for (const part of ["SHOULDER", "HIP", "KNEE"]) q[LM[`RIGHT_${part}`]] = { x: 0, y: 0, z: 0, visibility: 0 };
      return q;
    };
    expect(reps(feed(engine, cycles(oneSide(seated), oneSide(standing), 3)))).toBe(3);
  });
});
