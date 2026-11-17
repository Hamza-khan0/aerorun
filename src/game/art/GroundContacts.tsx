import { useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute } from "three";
import { heightAt } from "../openworld/data";
import { useSurfaces } from "./SurfaceLibrary";
export function GroundContacts({
  items,
}: {
  items: { x: number; z: number; size: number }[];
}) {
  const maps = useSurfaces();
  const geometry = useMemo(() => {
    const v: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (const item of items) {
      const base = v.length / 3,
        r = item.size * 0.65;
      for (const [x, z] of [
        [-r, -r],
        [r, -r],
        [-r, r],
        [r, r],
      ]) {
        const xx = item.x + x,
          zz = item.z + z;
        v.push(xx, heightAt(xx, zz) + 0.06, zz);
      }
      uv.push(0, 0, 1, 0, 0, 1, 1, 1);
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }, [items]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} renderOrder={1}>
      <meshBasicMaterial
        map={maps.contact}
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </mesh>
  );
}
