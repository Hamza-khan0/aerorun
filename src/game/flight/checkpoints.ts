export const aerialRings = [
  { x: 0, y: 8, z: -28, nx: 0, ny: 0, nz: 1, radius: 6 },
  { x: 0, y: 12, z: -65, nx: 0, ny: 0, nz: 1, radius: 6 },
  { x: 38, y: 16, z: -68, nx: -1, ny: 0, nz: 0, radius: 6 },
  { x: 65, y: 12, z: -25, nx: 0, ny: 0, nz: -1, radius: 6 },
];
export type Point3 = { x: number; y: number; z: number };
/** Ordered forward plane crossing, with swept intersection so a fast car cannot skip a ring. */
export function crossesRing(
  from: Point3,
  to: Point3,
  ring: (typeof aerialRings)[number],
) {
  const before =
      (from.x - ring.x) * ring.nx +
      (from.y - ring.y) * ring.ny +
      (from.z - ring.z) * ring.nz,
    after =
      (to.x - ring.x) * ring.nx +
      (to.y - ring.y) * ring.ny +
      (to.z - ring.z) * ring.nz;
  if (before <= 0 || after > 0) return false;
  const fraction = before / (before - after),
    x = from.x + (to.x - from.x) * fraction - ring.x,
    y = from.y + (to.y - from.y) * fraction - ring.y,
    z = from.z + (to.z - from.z) * fraction - ring.z;
  return x * x + y * y + z * z <= (ring.radius - 0.5) ** 2;
}
