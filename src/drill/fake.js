// Synthetic landmarks for demos and tests: `#/drill?fake=1` runs a drill without a person in front of the camera.
// Standing pose: torso 0.25 long, thigh and shin 0.2, y grows down (MediaPipe convention).

export function pose({ kneeL = 178, kneeR = 178, hipX = 0.5, hipY = 0.55, lean = 0, wristL = -0.5, elbowL = -0.4, handsX = 0, liftL = 0, liftR = 0, stance = 0.18, noseX = 0.5 } = {}) {
  const l = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.95 }));
  const set = (i, x, y) => (l[i] = { x, y, z: 0, visibility: 0.95 });
  const shX = hipX + lean;
  const shY = hipY - 0.25;
  set(11, shX - 0.06, shY);
  set(12, shX + 0.06, shY);
  set(23, hipX - 0.05, hipY);
  set(24, hipX + 0.05, hipY);
  set(13, shX - 0.08, shY - elbowL * 0.25);
  set(15, shX - 0.08 + handsX, shY - wristL * 0.25);
  set(14, shX + 0.08, shY + 0.12);
  set(16, shX + 0.08 + handsX, shY + 0.25);
  const leg = (hipIdx, ang, lift, sign) => {
    const hx = hipX + sign * 0.05;
    const ky = hipY + 0.2 - lift;
    set(hipIdx + 2, hx, ky);
    const th = (ang * Math.PI) / 180;
    set(hipIdx + 4, hx + sign * (0.2 * Math.sin(th) + (stance - 0.1) / 2), ky - 0.2 * Math.cos(th));
  };
  leg(23, kneeL, liftL, -1);
  leg(24, kneeR, liftR, 1);
  set(0, noseX, shY - 0.1);
  return l;
}

/** A looping fake athlete for each drill kind; `t` in ms. */
export function fakeLandmarks(kind, t) {
  const phase = (t % 2000) / 2000;
  switch (kind) {
    case "footwork":
      return phase < 0.5 ? pose({ kneeL: 112, hipX: 0.5 + 0.1 * Math.sin(phase * Math.PI * 2) }) : pose();
    case "swing":
      return phase < 0.4 ? pose({ wristL: 0.7, elbowL: 0.45 }) : pose();
    case "drive":
      return phase < 0.4 ? pose({ handsX: 0.22, kneeL: 128, noseX: 0.3 }) : pose();
    case "quickfeet":
      return Math.floor(t / 300) % 2 ? pose({ liftL: 0.17 }) : pose({ liftR: 0.17 });
    case "squatjump":
      return phase < 0.4 ? pose({ kneeL: 100, kneeR: 100, hipY: 0.62 }) : phase < 0.55 ? pose({ hipY: 0.4 }) : pose();
    default:
      return pose({ kneeL: 140, kneeR: 140, stance: 0 });
  }
}
