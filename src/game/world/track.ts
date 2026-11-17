import {
  CatmullRomCurve3,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
// Clockwise loop: a long straight, sweeping corners and a tighter return.
export const trackCurve = new CatmullRomCurve3(
  [
    new Vector3(0, 0, 28),
    new Vector3(0, 0, -32),
    new Vector3(12, 0, -52),
    new Vector3(46, 0, -49),
    new Vector3(57, 0, -28),
    new Vector3(48, 0, -3),
    new Vector3(58, 0, 26),
    new Vector3(46, 0, 45),
    new Vector3(14, 0, 45),
  ],
  true,
  "catmullrom",
  0.2,
);
export const trackSegments = 100,
  trackWidth = 12;
export function trackSample(i: number, offset = 0) {
  const u =
    (((i % trackSegments) + trackSegments) % trackSegments) / trackSegments;
  const p = trackCurve.getPointAt(u);
  const tangent = trackCurve.getTangentAt(u);
  return {
    x: p.x + tangent.z * offset,
    z: p.z - tangent.x * offset,
    y: 0.025,
    yaw: Math.atan2(tangent.x, tangent.z),
  };
}
export function makeRoad(width = trackWidth, height = 0.025) {
  const vertices: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= trackSegments; i++) {
    for (const side of [-1, 1]) {
      const p = trackSample(i, (side * width) / 2);
      vertices.push(p.x, height, p.z);
    }
  }
  for (let i = 0; i < trackSegments; i++) {
    const n = i * 2;
    indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  g.setAttribute(
    "uv",
    new Float32BufferAttribute(
      vertices.flatMap((_, i) =>
        i % 3 === 0 ? [vertices[i] / 6, vertices[i + 2] / 6] : [],
      ),
      2,
    ),
  );
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
