import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useRapier } from "@react-three/rapier";
import { PerspectiveCamera, Vector3 } from "three";
import { vehiclePose as p } from "../vehicle/state";
import { cameraConfig } from "../config";
import { drivingSettings as settings } from "../settings/settings";
export function ChaseCamera() {
  const { world, rapier } = useRapier();
  const target = useRef(new Vector3()),
    desired = useRef(new Vector3()),
    direction = useRef(new Vector3());
  const lastReset = useRef(-1);
  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1),
      speed = Math.abs(p.speed),
      distance =
        cameraConfig.distance +
        Math.min(2, speed * 0.04) +
        p.boost +
        p.wingDeployment * 3;
    const yaw = p.yaw + p.slipAngle * p.drift * 0.25;
    target.current.set(
      p.x - Math.sin(p.yaw) * Math.min(4, speed * 0.1),
      p.y + 0.6 + Math.sin(p.pitchAngle) * p.wingDeployment * 3,
      p.z - Math.cos(p.yaw) * Math.min(4, speed * 0.1),
    );
    desired.current.set(
      p.x + Math.sin(yaw) * distance,
      p.y +
        cameraConfig.height * (1 - 0.3 * p.wingDeployment) +
        (p.motion === "airborne" ? 0.6 : 0),
      p.z + Math.cos(yaw) * distance,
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
        1 - Math.exp(-cameraConfig.smoothing * settings.camera * dt),
      );
    const shake =
      (p.impact * 0.12 + p.boost * 0.025 + Math.max(0, speed - 25) * 0.0006) *
      settings.shake *
      settings.effects;
    camera.position.x += Math.sin(clock.elapsedTime * 43) * shake;
    camera.position.y += Math.cos(clock.elapsedTime * 51) * shake;
    const bank =
      Math.sin(p.bankAngle * 0.12 * settings.effects) * p.wingDeployment;
    camera.up.set(-Math.cos(yaw) * bank, 1, Math.sin(yaw) * bank).normalize();
    camera.lookAt(target.current);
    if (camera instanceof PerspectiveCamera) {
      const fov =
        55 + (Math.min(12, speed * 0.3) + p.boost * 8) * settings.effects;
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-4 * dt));
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
