import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { vehiclePose } from "../vehicle/state";
import { cameraConfig } from "../config";
const desired = new Vector3();
export function ChaseCamera() {
  useFrame(({ camera }, delta) => {
    const p = vehiclePose;
    desired.set(
      p.x + Math.sin(p.yaw) * cameraConfig.distance,
      p.y + cameraConfig.height,
      p.z + Math.cos(p.yaw) * cameraConfig.distance,
    );
    camera.position.lerp(
      desired,
      1 - Math.exp(-cameraConfig.smoothing * Math.min(delta, 0.1)),
    );
    camera.lookAt(p.x, p.y + 0.3, p.z);
  });
  return null;
}
