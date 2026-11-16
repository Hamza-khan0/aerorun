import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useRapier } from "@react-three/rapier";
import { Vector3 } from "three";
import { vehiclePose } from "../vehicle/state";
import { cameraConfig } from "../config";
export function ChaseCamera() {
  const { world, rapier } = useRapier();
  const target = useRef(new Vector3()),
    desired = useRef(new Vector3()),
    direction = useRef(new Vector3());
  const lastReset = useRef(-1);
  useFrame(({ camera }, delta) => {
    const p = vehiclePose;
    target.current.set(p.x, p.y + 0.6, p.z);
    desired.current.set(
      p.x + Math.sin(p.yaw) * cameraConfig.distance,
      p.y + cameraConfig.height,
      p.z + Math.cos(p.yaw) * cameraConfig.distance,
    );
    direction.current.copy(desired.current).sub(target.current);
    const length = direction.current.length();
    direction.current.normalize();
    const hit = world.castRay(
      new rapier.Ray(target.current, direction.current),
      length,
      true,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      undefined,
      (c) => c.parent()?.isFixed() ?? false,
    );
    if (hit)
      desired.current
        .copy(target.current)
        .addScaledVector(
          direction.current,
          Math.max(0.8, hit.timeOfImpact - 0.4),
        );
    if (lastReset.current !== p.resetVersion) {
      camera.position.copy(desired.current);
      lastReset.current = p.resetVersion;
    } else
      camera.position.lerp(
        desired.current,
        1 - Math.exp(-cameraConfig.smoothing * Math.min(delta, 0.1)),
      );
    camera.lookAt(target.current);
  });
  return null;
}
