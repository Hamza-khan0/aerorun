import { useSurfaces } from "../art/SurfaceLibrary";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import { Mesh, MeshBasicMaterial } from "three";
import { aerialRings } from "./checkpoints";
import { vehiclePose as p } from "../vehicle/state";
function AerialRing({ index }: { index: number }) {
  const r = aerialRings[index],
    mesh = useRef<Mesh>(null);
  useFrame(() => {
    if (!mesh.current) return;
    const mat = mesh.current.material as MeshBasicMaterial;
    mat.color.set(index === p.checkpointIndex ? "#ffd36a" : "#58c4d1");
    mat.opacity = index === p.checkpointIndex ? 1 : 0.7;
  });
  return (
    <group position={[r.x, r.y, r.z]} rotation={[0, r.nx ? Math.PI / 2 : 0, 0]}>
      <mesh ref={mesh}>
        <torusGeometry args={[r.radius, 0.25, 6, 36]} />
        <meshBasicMaterial color="#ffd36a" transparent />
      </mesh>
      <mesh position={[0, -r.radius - 0.8, 0]}>
        <boxGeometry args={[1.5, 0.18, 0.15]} />
        <meshBasicMaterial color="#ffd36a" />
      </mesh>
    </group>
  );
}
export function AerialWorld() {
  const maps = useSurfaces();
  return (
    <group>
      {aerialRings.map((_, i) => (
        <AerialRing key={i} index={i} />
      ))}
      <mesh position={[28, 0.06, 26]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[9, 32]} />
        <meshStandardMaterial color="#727d71" />
      </mesh>
      <mesh position={[28, 0.08, 26]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7, 7.4, 32]} />
        <meshBasicMaterial color="#fff0be" />
      </mesh>
      <mesh position={[28, 0.09, 26]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.4, 8]} />
        <meshBasicMaterial color="#fff0be" />
      </mesh>
      <mesh position={[28, 0.09, 26]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[0.4, 8]} />
        <meshBasicMaterial color="#fff0be" />
      </mesh>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[65, 9, -53]}
        collisionGroups={0x0002ffff}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[8, 18, 8]} />
          <meshStandardMaterial map={maps.facade} color="#afaaa1" />
        </mesh>
      </RigidBody>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[-27, 7, -35]}
        collisionGroups={0x0002ffff}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[6, 14, 16]} />
          <meshStandardMaterial map={maps.facade} color="#b3b5af" />
        </mesh>
      </RigidBody>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[36, 14, -40]}
        collisionGroups={0x0002ffff}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[14, 1, 10]} />
          <meshStandardMaterial color="#7e8584" />
        </mesh>
      </RigidBody>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[30, 6, -40]}
        collisionGroups={0x0002ffff}
      >
        <mesh>
          <boxGeometry args={[1.2, 12, 2]} />
          <meshStandardMaterial color="#7e8584" />
        </mesh>
      </RigidBody>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[42, 6, -40]}
        collisionGroups={0x0002ffff}
      >
        <mesh>
          <boxGeometry args={[1.2, 12, 2]} />
          <meshStandardMaterial color="#7e8584" />
        </mesh>
      </RigidBody>
    </group>
  );
}
