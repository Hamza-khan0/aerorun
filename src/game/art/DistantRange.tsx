import { useMemo, useEffect } from "react";
import { BufferGeometry, Float32BufferAttribute, Color } from "three";
export function DistantRange() {
  const geometry = useMemo(() => {
    const v: number[] = [],
      indices: number[] = [],
      colors: number[] = [];
    const n = 192;
    for (let ring = 0; ring < 4; ring++)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2,
          r = 870 + ring * 170,
          peak =
            100 + 90 * Math.sin(a * 7) ** 2 + 100 * Math.sin(a * 13 + 0.7) ** 2,
          y =
            ring === 0
              ? -8
              : ring === 1
                ? peak * 0.55
                : ring === 2
                  ? peak
                  : -10;
        v.push(Math.sin(a) * r, y, Math.cos(a) * r);
        const shade = 0.78 + 0.15 * Math.sin(a * 7 + 0.3),
          c = new Color(
            y > 250 ? "#bec4c0" : ring === 1 ? "#839393" : "#9babae",
          );
        c.multiplyScalar(shade);
        colors.push(c.r, c.g, c.b);
      }
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < n; i++) {
        const a = ring * (n + 1) + i;
        indices.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(v, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial vertexColors side={2} fog={false} />
    </mesh>
  );
}
