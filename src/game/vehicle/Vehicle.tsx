import { useRef } from "react";
import {
  RigidBody,
  CuboidCollider,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import { controls } from "../input/controls";
import { vehiclePose } from "./state";
export function CarModel() {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[1.65, 0.45, 3.1]} />
        <meshStandardMaterial color="#edff71" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.44, -0.25]} castShadow>
        <boxGeometry args={[1.35, 0.5, 1.4]} />
        <meshStandardMaterial color="#16343c" />
      </mesh>
      <mesh position={[0, 0.25, 1.3]}>
        <boxGeometry args={[1.8, 0.12, 0.35]} />
        <meshStandardMaterial color="#20313c" />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <mesh
            key={`${x}${z}`}
            position={[x * 0.85, -0.18, z]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.36, 0.36, 0.26, 10]} />
            <meshStandardMaterial color="#172c34" />
          </mesh>
        )),
      )}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.03, -1.56]}>
          <boxGeometry args={[0.35, 0.12, 0.03]} />
          <meshBasicMaterial color="#f5fff4" />
        </mesh>
      ))}
    </group>
  );
}
export function Vehicle({ active }: { active: boolean }) {
  const body = useRef<RapierRigidBody>(null);
  const heading = useRef(0);
  useBeforePhysicsStep(() => {
    const rb = body.current;
    if (!rb) return;
    const input = controls.read();
    const velocity = rb.linvel();
    if (active) {
      heading.current -=
        input.steer * 0.025 * Math.min(1, vehiclePose.speed / 2 + 0.2);
      const speed = Math.max(
        0,
        Math.min(
          18,
          vehiclePose.speed + input.throttle * 0.12 - input.brake * 0.3 - 0.025,
        ),
      );
      rb.setLinvel(
        {
          x: -Math.sin(heading.current) * speed,
          y: velocity.y,
          z: -Math.cos(heading.current) * speed,
        },
        true,
      );
      rb.setRotation(
        {
          x: 0,
          y: Math.sin(heading.current / 2),
          z: 0,
          w: Math.cos(heading.current / 2),
        },
        true,
      );
      vehiclePose.speed = speed;
    }
    const p = rb.translation();
    if (p.y < -8 || Math.abs(p.x) > 95 || Math.abs(p.z) > 95) {
      rb.setTranslation({ x: 0, y: 1, z: 8 }, true);
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      heading.current = 0;
      vehiclePose.speed = 0;
    }
    Object.assign(vehiclePose, {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: heading.current,
    });
  });
  return (
    <RigidBody
      ref={body}
      position={[0, 1, 8]}
      colliders={false}
      enabledRotations={[false, false, false]}
      friction={0.8}
      restitution={0.05}
      linearDamping={0.5}
    >
      <CuboidCollider args={[0.9, 0.5, 1.6]} />
      <CarModel />
    </RigidBody>
  );
}
