export type Landmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};
export type Observation = {
  points: Landmark[];
  angle: number;
  height: number;
  gesture: string;
  valid: boolean;
};
export const mapping = {
  open: "accelerate",
  fists: "brake",
  pinch: "boost",
  oneFist: "handbrake",
  high: "action",
  low: "jump",
} as const;
export function observe(mode: string, sets: Landmark[][]): Observation {
  const empty = {
    points: [],
    angle: 0,
    height: 0,
    gesture: "lost",
    valid: false,
  };
  if (mode === "pose") {
    const p = sets[0];
    if (
      !p ||
      [11, 12, 15, 16, 23, 24].some(
        (i) => !p[i] || (p[i].visibility ?? 0) < 0.65,
      )
    )
      return empty;
    const a = p[11],
      b = p[12],
      height = (p[15].y + p[16].y) / 2;
    return {
      points: p,
      angle: Math.atan2(b.y - a.y, Math.abs(b.x - a.x)),
      height,
      gesture:
        p[15].y < a.y - 0.15 && p[16].y < b.y - 0.15
          ? "high"
          : p[15].y > p[23].y && p[16].y > p[24].y
            ? "fists"
            : "open",
      valid: true,
    };
  }
  if (sets.length !== 2 || sets.some((p) => p.length !== 21)) return empty;
  const hands = [...sets].sort((a, b) => a[0].x - b[0].x),
    a = hands[0][0],
    b = hands[1][0];
  if (b.x - a.x < 0.12) return empty;
  const dist = (a: Landmark, b: Landmark) => Math.hypot(a.x - b.x, a.y - b.y);
  const fist = (p: Landmark[]) =>
    [8, 12, 16, 20].filter(
      (i) => dist(p[i], p[0]) < dist(p[i - 2], p[0]) * 1.12,
    ).length >= 3;
  const fists = hands.filter(fist).length,
    height = (a.y + b.y) / 2;
  const pinch = hands.every((p) => dist(p[4], p[8]) < dist(p[0], p[9]) * 0.35);
  return {
    points: hands.flat(),
    angle: Math.atan2(b.y - a.y, b.x - a.x),
    height,
    gesture:
      height < 0.2
        ? "high"
        : height > 0.82
          ? "low"
          : fists === 2
            ? "fists"
            : fists === 1
              ? "oneFist"
              : pinch
                ? "pinch"
                : "open",
    valid: true,
  };
}
export function createFilter() {
  return { steer: 0, candidate: "", since: 0, latched: false };
}
export function interpret(
  s: ReturnType<typeof createFilter>,
  o: Observation,
  now: number,
  neutral: number,
  maxAngle: number,
  dead: number,
  mirror: boolean,
) {
  const target = o.valid
    ? Math.max(-1, Math.min(1, (o.angle - neutral) / maxAngle)) *
      (mirror ? -1 : 1)
    : 0;
  s.steer += ((Math.abs(target) < dead ? 0 : target) - s.steer) * 0.4;
  if (!o.valid) {
    s.candidate = "";
    s.latched = false;
    return { steer: s.steer, gesture: "lost", pulse: false };
  }
  if (s.candidate !== o.gesture) {
    s.candidate = o.gesture;
    s.since = now;
    s.latched = false;
  }
  const confirmed = now - s.since > 450,
    pulse = confirmed && !s.latched;
  if (confirmed) s.latched = true;
  return {
    steer: s.steer,
    gesture: confirmed ? o.gesture : "candidate",
    pulse,
  };
}
