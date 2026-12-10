// Live drill catalogue: sports, drills and what each one measures. Pure data, no DOM.
// `kind` picks the counting rule in metrics.js; `target` is the rep goal used for XP (forgiving, about 60% of a good pace).

export const SPORTS = [
  { id: "badminton", label: "Badminton", icon: "sports_tennis" },
  { id: "cricket", label: "Cricket", icon: "sports_cricket" },
  { id: "football", label: "Football", icon: "sports_soccer" },
  { id: "any", label: "Any sport", icon: "sports" },
];

export const DRILLS = [
  {
    id: "badminton-footwork",
    sport: "badminton",
    kind: "footwork",
    label: "Shadow footwork",
    blurb: "Lunge out to a corner, push back to centre. Repeat.",
    seconds: 90,
    target: 20,
    repLabel: "lunges",
    paceUnit: "/min",
    needs: "body",
    focus: "lunge depth (knee angle), recovery time back to centre, balance",
  },
  {
    id: "badminton-swing",
    sport: "badminton",
    kind: "swing",
    label: "Overhead swing",
    blurb: "Racket arm up and over, again and again. Elbow high.",
    seconds: 60,
    target: 20,
    repLabel: "swings",
    paceUnit: "/min",
    needs: "upper",
    focus: "elbow height at the top of the swing, swing count, balance",
  },
  {
    id: "cricket-drive",
    sport: "cricket",
    kind: "drive",
    label: "Shadow drive",
    blurb: "Front-foot drive, no ball. Bend the front knee, head over the foot.",
    seconds: 60,
    target: 15,
    repLabel: "drives",
    paceUnit: "/min",
    needs: "body",
    focus: "front knee bend, head over the front foot, balance",
  },
  {
    id: "football-quick-feet",
    sport: "football",
    kind: "quickfeet",
    label: "High knees / quick feet",
    blurb: "Run on the spot. Knees up, feet light and fast.",
    seconds: 60,
    target: 80,
    repLabel: "steps",
    paceUnit: " steps/min",
    needs: "body",
    focus: "steps per minute, how high the knees come up, balance",
  },
  {
    id: "football-squat-jump",
    sport: "football",
    kind: "squatjump",
    label: "Squat-jump balance",
    blurb: "Sink into a squat, jump, land soft and steady.",
    seconds: 60,
    target: 12,
    repLabel: "jumps",
    paceUnit: "/min",
    needs: "body",
    focus: "squat depth before the jump, landing balance",
  },
  {
    id: "any-ready",
    sport: "any",
    kind: "ready",
    label: "Ready position",
    blurb: "Feet wider than shoulders, knees soft. Hold it.",
    seconds: 60,
    target: 8,
    repLabel: "5 s holds",
    paceUnit: "% in position",
    needs: "body",
    focus: "stance width, knee bend, how still you hold",
  },
];

export const drillById = (id) => DRILLS.find((d) => d.id === id) ?? null;
export const drillsFor = (sport) => DRILLS.filter((d) => d.sport === sport);
export const sportById = (id) => SPORTS.find((s) => s.id === id) ?? null;
