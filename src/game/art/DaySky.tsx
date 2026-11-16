import { useMemo, useEffect } from "react";
import { BackSide, Color, Float32BufferAttribute, SphereGeometry } from "three";
export function DaySky() {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(1600, 24, 12),
      p = g.attributes.position,
      colors = [],
      bottom = new Color("#d7ead6"),
      top = new Color("#70c6ec"),
      c = new Color();
    for (let i = 0; i < p.count; i++) {
      const t = Math.max(0, Math.min(1, (p.getY(i) / 1600 + 0.05) * 1.4));
      c.copy(bottom).lerp(top, t);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} renderOrder={-1}>
      <meshBasicMaterial
        vertexColors
        side={BackSide}
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </mesh>
  );
}
