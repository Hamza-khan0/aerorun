import { useSurfaces } from "./SurfaceLibrary";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, MeshBasicMaterial } from "three";
import { vehiclePose as p } from "../vehicle/state";
/** Geometry-only contact approximation: no render target or dynamic light on Low. */
export function VehicleShadow() {
  const maps = useSurfaces();
  const ref = useRef<Mesh>(null);
  useFrame(() => {
    if (!ref.current) return;
    const clearance = p.groundClearance > 0 ? p.groundClearance : p.y;
    const altitude = Math.max(0, clearance - 0.4);
    ref.current.position.set(p.x, p.y - clearance + 0.045, p.z);
    ref.current.rotation.set(-Math.PI / 2, 0, -p.yaw);
    ref.current.scale.set(
      1.1 + Math.min(1, altitude * 0.03),
      1.9 + Math.min(1, altitude * 0.03),
      1,
    );
    ref.current.visible = altitude < 25;
    (ref.current.material as MeshBasicMaterial).opacity =
      0.8 * Math.max(0, 1 - altitude / 25);
  });
  return (
    <mesh ref={ref} renderOrder={1}>
      <planeGeometry args={[2.5, 2.5]} />
      <meshBasicMaterial
        map={maps.contact}
        color="white"
        transparent
        opacity={0.22}
        depthWrite={false}
      />
    </mesh>
  );
}
