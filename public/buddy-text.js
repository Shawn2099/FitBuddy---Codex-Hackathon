/* global self */
// Text for the persistent "buddy" notification. Shared by the service worker (importScripts) and tests.
(function (g) {
  var WATER_GOAL = 8;
  function dayKey(d) {
    d = d || new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + String(d.getDate()).padStart(2, "0");
  }
  /** Counts for today; a snapshot from an earlier day counts as zero. */
  function todayCounts(snap, now) {
    var ok = snap && snap.day === dayKey(now);
    return { water: ok ? snap.water | 0 : 0, chai: ok ? snap.chai | 0 : 0, snack: ok ? snap.snack | 0 : 0 };
  }
  // Buddy voice: short, warm, light Manglish (max one Malayalam word per sentence). Rotates deterministically.
  var TAILS_BEHIND = ["tap to log more", "tap me, machane", "one more sip, eda?", "scene illa, keep going"];
  var TAILS_DONE = ["Water goal done, pwoli!", "Goal smashed, machane!", "Kidu! Goal reached", "Hydrated, eda! Tap to log more"];
  function pick(list, seed) {
    return list[Math.abs(seed | 0) % list.length];
  }
  /** Whole minutes since the last move, from snap.sitStart (ms), or null when unknown. */
  function sittingMin(snap, nowMs) {
    if (!snap || !snap.sitStart) return null;
    return Math.max(0, Math.floor((nowMs - snap.sitStart) / 60000));
  }
  function buddyText(snap, now) {
    var c = todayCounts(snap, now);
    var seed = c.water + c.chai * 3 + c.snack * 5;
    var tail = pick(c.water >= WATER_GOAL ? TAILS_DONE : TAILS_BEHIND, seed);
    var parts = ["\uD83D\uDCA7 " + c.water + "/" + WATER_GOAL];
    var ok = snap && snap.day === dayKey(now);
    if (ok && snap.steps != null) parts.push("\uD83D\uDEB6 " + Number(snap.steps).toLocaleString("en-US") + " steps");
    var sit = sittingMin(snap, (now || new Date()).getTime());
    if (sit != null) parts.push("\uD83E\uDE91 " + sit + " min sitting");
    return { title: "FitBuddy", body: parts.join(" \u00B7 ") + "\n" + tail };
  }
  /** Snapshot after one more of `item` (water, chai, snack); other items leave it unchanged. */
  function bump(snap, item, now) {
    var c = todayCounts(snap, now);
    if (item in c) c[item] += 1;
    return { water: c.water, chai: c.chai, snack: c.snack, day: dayKey(now), steps: snap ? snap.steps : null, sitStart: snap ? snap.sitStart : null };
  }
  g.buddyText = { WATER_GOAL: WATER_GOAL, dayKey: dayKey, todayCounts: todayCounts, buddyText: buddyText, sittingMin: sittingMin, bump: bump };
})(typeof self !== "undefined" ? self : globalThis);
