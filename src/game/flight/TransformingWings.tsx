import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { vehiclePose as p } from "../vehicle/state";
export function TransformingWings() {
  const wings = useRef<(Group | null)[]>([]),
    jets = useRef<Group>(null);
  useFrame(() => {
    wings.current.forEach((g, i) => {
      if (!g) return;
      const side = i === 0 ? -1 : 1;
      g.rotation.y = side * (1 - p.wingDeployment) * 1.48;
      g.rotation.x = p.pitchAngle * 0.12;
      g.children[1].rotation.x = p.bankAngle * side * 0.2;
    });
    if (jets.current) jets.current.position.y = -0.08 - p.wingDeployment * 0.18;
  });
  return (
    <group>
      {[-1, 1].map((side, i) => (
        <group
          key={side}
          position={[side * 0.65, 0, 0.2]}
          ref={(el) => {
            wings.current[i] = el;
          }}
        >
          <mesh position={[side * 1.35, 0, 0]} castShadow>
            <boxGeometry args={[2.8, 0.1, 1.4]} />
            <meshStandardMaterial
              color="#d7ed82"
              metalness={0.15}
              roughness={0.6}
            />
          </mesh>
          <group position={[side * 1.35, 0, 0.6]}>
            <mesh>
              <boxGeometry args={[2.6, 0.08, 0.22]} />
              <meshStandardMaterial color="#375b62" />
            </mesh>
          </group>
          <mesh position={[side * 0.2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.6, 8]} />
            <meshStandardMaterial color="#35535a" />
          </mesh>
        </group>
      ))}
      <group ref={jets}>
        {[-0.58, 0.58].map((x) => (
          <mesh
            key={x}
            position={[x, -0.08, 1.55]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.22, 0.18, 0.55, 10]} />
            <meshStandardMaterial
              color="#31525d"
              emissive="#429eac"
              emissiveIntensity={0.3}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
