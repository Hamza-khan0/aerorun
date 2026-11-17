import {
  BoxGeometry,
  BufferGeometry,
  PlaneGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Color,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
function shade(g: BufferGeometry, color: string) {
  const p = g.attributes.position,
    c = new Color(color),
    v = [];
  for (let i = 0; i < p.count; i++) {
    const k = 0.64 + 0.36 * Math.max(0, Math.min(1, p.getY(i) + 0.5));
    v.push(c.r * k, c.g * k, c.b * k);
  }
  g.setAttribute("color", new Float32BufferAttribute(v, 3));
  return g.toNonIndexed();
}
export function pineGeometry() {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const g = new PlaneGeometry(1, 1);
    g.rotateY((i * Math.PI) / 3);
    parts.push(shade(g, "#ffffff"));
    g.dispose();
  }
  const result = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return result;
}
export function buildingGeometry() {
  const g = new BoxGeometry(1, 1, 1),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    uv.setY(
      i,
      face === 2 || face === 3 ? 0.76 + uv.getY(i) * 0.23 : uv.getY(i) * 0.74,
    );
  }
  return g;
}
export function rockGeometry() {
  const g = new IcosahedronGeometry(0.5, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      f = 1 + 0.18 * Math.sin(x * 32 + y * 19 + z * 23);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  g.computeVertexNormals();
  return g;
}
