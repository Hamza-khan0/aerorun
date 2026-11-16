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
    root.current.position.y = -0.08 - p.wingDeployment * 0.18;
    const length =
      (0.3 + p.jetPower * 0.55 + p.boost * 0.8) *
      (0.5 + drivingSettings.effects * 0.5) *
      (1 + Math.sin(clock.elapsedTime * 37) * 0.08);
    root.current.children.forEach((group) => {
      group.children.forEach((mesh, i) => {
        const size = length * (i === 0 ? 1 : 0.65);
        mesh.scale.y = size;
        mesh.position.z = size * 0.5;
      });
    });
  });
  return (
    <group ref={root} position={[0, -0.08, 1.87]}>
      {[-0.58, 0.58].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.16, 1, 6]} />
            <meshBasicMaterial
              color="#69e7f1"
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.085, 1, 6]} />
            <meshBasicMaterial
              color="#fff1bf"
              transparent
              opacity={0.9}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
