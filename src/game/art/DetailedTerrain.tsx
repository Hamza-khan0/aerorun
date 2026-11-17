import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry } from "three";
import { useVisualQuality } from "./qualityContext";
import { useSurfaces } from "./SurfaceLibrary";
import { vehiclePose as p } from "../vehicle/state";
export function DetailedTerrain({ fallback }: { fallback: BufferGeometry }) {
  const { quality, scale } = useVisualQuality(),
    maps = useSurfaces(),
    [geometry, setGeometry] = useState<BufferGeometry | null>(null),
    worker = useRef<Worker | null>(null),
    busy = useRef(false),
    requested = useRef(""),
    timer = useRef(1);
  useEffect(() => {
    const w = new Worker(new URL("./terrain.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    let alive = true;
    w.onmessage = (e) => {
      busy.current = false;
      if (!alive) return;
      const d = e.data.data,
        g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(d.positions, 3));
      g.setAttribute("normal", new BufferAttribute(d.normals, 3));
      g.setAttribute("uv", new BufferAttribute(d.uv, 2));
      g.setAttribute("color", new BufferAttribute(d.colors, 3));
      g.setIndex(new BufferAttribute(d.indices, 1));
      g.computeBoundingSphere();
      setGeometry(g);
    };
    w.onerror = () => {
      busy.current = false;
      worker.current = null;
      w.terminate();
    };
    return () => {
      alive = false;
      w.terminate();
      worker.current = null;
    };
  }, []);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  useFrame((_, dt) => {
    timer.current += dt;
    if (timer.current < 1 || busy.current || !worker.current) return;
    timer.current = 0;
    const level =
        quality === "high" && scale >= 0.95
          ? 2
          : quality !== "low" && scale >= 0.8
            ? 1
            : 0,
      x = Math.round(p.x / 100) * 100,
      z = Math.round(p.z / 100) * 100,
      key = `${level}:${x}:${z}`;
    if (key === requested.current) return;
    requested.current = key;
    busy.current = true;
    worker.current.postMessage({ level, x, z, key });
  });
  return (
    <mesh geometry={geometry || fallback} receiveShadow dispose={null}>
      <meshStandardMaterial map={maps.ground} vertexColors roughness={1} />
    </mesh>
  );
}
