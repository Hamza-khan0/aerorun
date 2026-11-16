import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { vehiclePose as p } from "./state";
import { drivingSettings } from "../settings/settings";
export function BoostExhaust() {
  const root = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!root.current) return;
    root.current.visible =
      (p.boost > 0.04 || p.jetPower > 0.05) && drivingSettings.effects > 0;
    root.current.scale.z =
      (0.4 + p.boost * 1.7 + p.jetPower * 0.8) *
      (1 + Math.sin(clock.elapsedTime * 40) * 0.12) *
      drivingSettings.effects;
  });
  return (
    <group ref={root}>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, -0.05, 2]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.15, 0.9, 6]} />
          <meshBasicMaterial color="#8deaff" transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
}
