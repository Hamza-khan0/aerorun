import { useMemo, useEffect } from "react";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { makeRoad, trackSample, trackSegments } from "./track";
import { TrackBarriers } from "./TrackBarriers";
export function TestWorld() {
  const road = useMemo(() => makeRoad(), []);
  useEffect(() => () => road.dispose(), [road]);
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[100, 0.4, 100]}
          position={[0, -0.4, 0]}
          friction={1}
        />
        <mesh receiveShadow position={[0, -0.4, 0]}>
          <boxGeometry args={[200, 0.8, 200]} />
          <meshStandardMaterial color="#839e78" />
        </mesh>
      </RigidBody>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color="#3b5357" side={2} />
      </mesh>
      {Array.from({ length: trackSegments }, (_, i) => {
        const p = trackSample(i);
        return (
          <group key={i}>
            {i % 2 === 0 && (
              <mesh
                position={[p.x, 0.035, p.z]}
                rotation={[-Math.PI / 2, 0, -p.yaw]}
              >
                <planeGeometry args={[0.13, 1.6]} />
                <meshBasicMaterial color="#ede8bc" />
              </mesh>
            )}
          </group>
        );
      })}
      <TrackBarriers />
      {/* Shallow speed table: rise, plateau, descent. Ray suspension follows the surfaces. */}
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[0, 0.1, -15]}
        rotation={[0.075, 0, 0]}
      >
        <mesh receiveShadow>
          <boxGeometry args={[10, 0.1, 4]} />
          <meshStandardMaterial color="#56686a" />
        </mesh>
      </RigidBody>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        position={[0, 0.1, -19]}
        rotation={[-0.075, 0, 0]}
      >
        <mesh receiveShadow>
          <boxGeometry args={[10, 0.1, 4]} />
          <meshStandardMaterial color="#56686a" />
        </mesh>
      </RigidBody>
      {[
        [3, 0.55, -28],
        [36, 0.55, 44],
      ].map(([x, y, z], i) => (
        <RigidBody
          key={i}
          type="fixed"
          position={[x, y, z]}
          colliders="cuboid"
          collisionGroups={0x0002ffff}
        >
          <mesh castShadow>
            <boxGeometry args={[1.3, 1.1, 1.3]} />
            <meshStandardMaterial color="#eeab68" />
          </mesh>
        </RigidBody>
      ))}
      {Array.from({ length: 35 }, (_, i) => {
        const x = i % 2 ? -15 - (i % 5) * 3 : 76 + (i % 3) * 4,
          z = i * 5 - 85;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 1, 0]}>
              <cylinderGeometry args={[0.2, 0.3, 2, 5]} />
              <meshStandardMaterial color="#6e6852" />
            </mesh>
            <mesh position={[0, 3, 0]} castShadow>
              <coneGeometry args={[1.8, 4, 6]} />
              <meshStandardMaterial color={i % 3 ? "#2f6d61" : "#59836b"} />
            </mesh>
          </group>
        );
      })}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 75, 5, -75]}>
          <coneGeometry args={[23, 22, 5]} />
          <meshStandardMaterial color="#63857e" />
        </mesh>
      ))}
      <group position={[0, 0, 1]}>
        {[-6.4, 6.4].map((x) => (
          <mesh key={x} position={[x, 3, 0]}>
            <boxGeometry args={[0.35, 6, 0.4]} />
            <meshStandardMaterial color="#def47b" />
          </mesh>
        ))}
        <mesh position={[0, 6, 0]}>
          <boxGeometry args={[13.1, 0.4, 0.5]} />
          <meshStandardMaterial color="#def47b" />
        </mesh>
      </group>
    </group>
  );
}
