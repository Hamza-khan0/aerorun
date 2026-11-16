export const WORLD = {
  half: 800,
  chunk: 200,
  soft: 755,
  recovery: 830,
  ceiling: 180,
  seed: 60617,
};
export type Point = { x: number; z: number };
export const regions = [
  {
    id: "hub",
    name: "Sunskip Raceway",
    x: 0,
    z: 0,
    color: "#83c9a0",
    sound: "countryside",
  },
  {
    id: "city",
    name: "Coral City",
    x: 400,
    z: -400,
    color: "#d9bc9a",
    sound: "city",
  },
  {
    id: "mountain",
    name: "Peach Peaks",
    x: 400,
    z: 400,
    color: "#d8ab8d",
    sound: "mountain",
  },
  {
    id: "country",
    name: "Mint Meadows",
    x: -400,
    z: 400,
    color: "#a3d39b",
    sound: "countryside",
  },
  {
    id: "coast",
    name: "Lagoon Lookout",
    x: -400,
    z: -400,
    color: "#b8d9bc",
    sound: "coast",
  },
];
export function regionAt(x: number, z: number) {
  return regions.reduce((a, b) =>
    Math.hypot(x - b.x, z - b.z) < Math.hypot(x - a.x, z - a.z) ? b : a,
  );
}
function rawHeight(x: number, z: number) {
  const mountain = 54 * Math.exp(-((x - 480) ** 2 + (z - 430) ** 2) / 60000);
  const hills = 8 * (Math.sin(x / 145) * Math.sin(z / 160) + 1);
  const blend = Math.min(1, Math.max(0, (Math.hypot(x, z) - 130) / 180));
  return (mountain + hills) * blend;
}
export const roads = [
  {
    id: "valley-loop",
    points: [
      [-400, -400],
      [400, -400],
      [400, 400],
      [-400, 400],
      [-400, -400],
    ],
    width: 18,
  },
  {
    id: "north-link",
    points: [
      [0, -40],
      [0, -400],
    ],
    width: 14,
  },
  {
    id: "south-link",
    points: [
      [28, 70],
      [28, 400],
    ],
    width: 14,
  },
  {
    id: "east-link",
    points: [
      [65, 0],
      [400, 0],
    ],
    width: 14,
  },
  {
    id: "west-link",
    points: [
      [-15, 0],
      [-400, 0],
    ],
    width: 14,
  },
  {
    id: "mountain-pass",
    points: [
      [400, 200],
      [570, 240],
      [630, 380],
      [550, 550],
      [400, 600],
      [270, 520],
      [230, 400],
      [400, 400],
    ],
    width: 16,
  },
  {
    id: "city-cross",
    points: [
      [250, -530],
      [250, -270],
      [550, -270],
      [550, -530],
      [250, -530],
    ],
    width: 14,
  },
];
export function roadDistance(x: number, z: number) {
  let best = Infinity;
  for (const r of roads)
    for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1],
        [bx, bz] = r.points[i],
        dx = bx - ax,
        dz = bz - az;
      const t = Math.max(
        0,
        Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
      );
      best = Math.min(
        best,
        Math.hypot(x - ax - t * dx, z - az - t * dz) - r.width / 2,
      );
    }
  return best;
}
export function surfaceAt(x: number, z: number) {
  return roadDistance(x, z) < 0
    ? "asphalt"
    : regionAt(x, z).id === "mountain"
      ? "rock"
      : "grass";
}
export const landmarks = [
  { id: "tower", name: "Coral Beacon", x: 460, z: -460, kind: "tower" },
  { id: "summit", name: "Peach Observatory", x: 550, z: 550, kind: "pad" },
  { id: "farm", name: "Meadow Windmill", x: -470, z: 450, kind: "windmill" },
  { id: "lagoon", name: "Hidden Lagoon", x: -530, z: -510, kind: "pad" },
  { id: "bridge", name: "Sunrise Viaduct", x: 0, z: 400, kind: "bridge" },
  { id: "tunnel", name: "Mint Tunnel", x: -400, z: -140, kind: "tunnel" },
];
export const checkpoints = [
  { x: 0, z: -220 },
  { x: 400, z: -300 },
  { x: 400, z: 180 },
  { x: 350, z: 400 },
  { x: -300, z: 400 },
  { x: -400, z: -260 },
];
export const airRoute = [
  { x: 0, z: -210, y: 35 },
  { x: 360, z: -350, y: 65 },
  { x: 500, z: 300, y: 110 },
  { x: 300, z: 500, y: 105 },
  { x: -350, z: 400, y: 60 },
  { x: -420, z: -300, y: 55 },
];
export const events = landmarks.map((l) => ({
  id: l.id + "-event",
  x: l.x,
  z: l.z,
  type: l.kind === "pad" ? "flight-challenge" : "time-trial",
}));
export type Prop = {
  x: number;
  z: number;
  y: number;
  size: number;
  kind: "tree" | "rock" | "building";
  color: string;
};
export function generateChunk(cx: number, cz: number): Prop[] {
  let seed = ((cx + 5) * 73856093) ^ ((cz + 5) * 19349663) ^ WORLD.seed;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const props: Prop[] = [];
  for (let i = 0; i < 30; i++) {
    const x = cx * 200 + random() * 200,
      z = cz * 200 + random() * 200;
    if (
      Math.hypot(x, z) < 110 ||
      roadDistance(x, z) < 15 ||
      landmarks.some((l) => Math.hypot(l.x - x, l.z - z) < 40)
    )
      continue;
    const city = regionAt(x, z).id === "city";
    const kind = city ? "building" : random() > 0.7 ? "rock" : "tree";
    props.push({
      x,
      z,
      y: heightAt(x, z),
      size: kind === "building" ? 8 + random() * 18 : 3 + random() * 6,
      kind,
      color: city
        ? ["#efaa86", "#e6d5ae", "#88b8bc"][i % 3]
        : kind === "rock"
          ? "#e5b78e"
          : "#419a80",
    });
  }
  return props;
}
export const chunkIds = Array.from({ length: 64 }, (_, i) => ({
  cx: (i % 8) - 4,
  cz: Math.floor(i / 8) - 4,
  id: `${(i % 8) - 4}_${Math.floor(i / 8) - 4}`,
}));
export function wantedChunks(
  x: number,
  z: number,
  y: number,
  speed: number,
  yaw: number,
  quality: string,
) {
  const ahead = Math.min(160, Math.abs(speed) * 3),
    px = x - Math.sin(yaw) * ahead,
    pz = z - Math.cos(yaw) * ahead;
  const radius = quality === "low" ? 310 : y > 45 ? 470 : 390;
  return chunkIds
    .filter(
      (c) =>
        Math.min(
          Math.hypot(c.cx * 200 + 100 - x, c.cz * 200 + 100 - z),
          Math.hypot(c.cx * 200 + 100 - px, c.cz * 200 + 100 - pz),
        ) < radius,
    )
    .sort(
      (a, b) =>
        Math.hypot(a.cx * 200 + 100 - px, a.cz * 200 + 100 - pz) -
        Math.hypot(b.cx * 200 + 100 - px, b.cz * 200 + 100 - pz),
    );
}
export const worldState = {
  region: "Sunskip Raceway",
  sound: "countryside",
  surface: "grass",
  active: 0,
  pending: 0,
  failed: 0,
  discovered: new Set<string>(),
  ground: 0,
  air: 0,
  collectibles: new Set<string>(),
  warning: "",
  x: 0,
  z: 0,
};

export function heightAt(x: number, z: number) {
  let h = rawHeight(x, z);
  for (const l of landmarks.filter((l) => l.kind === "pad")) {
    const d = Math.hypot(x - l.x, z - l.z),
      blend = Math.max(0, Math.min(1, (d - 22) / 20));
    h = rawHeight(l.x, l.z) * (1 - blend) + h * blend;
  }
  return h;
}
