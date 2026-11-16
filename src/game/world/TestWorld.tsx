import { RigidBody } from "@react-three/rapier";
export function TestWorld() {
  return (
    <group>
      <RigidBody type="fixed" friction={1}>
        <mesh receiveShadow position={[0, -0.4, 0]}>
          <boxGeometry args={[200, 0.8, 200]} />
          <meshStandardMaterial color="#839e78" />
        </mesh>
      </RigidBody>
      <mesh
        receiveShadow
        position={[0, 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[13, 180]} />
        <meshStandardMaterial color="#3b5357" />
      </mesh>
      {Array.from({ length: 25 }, (_, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.025, i * 7 - 84]}
        >
          <planeGeometry args={[0.13, 3]} />
          <meshBasicMaterial color="#e7e3ba" />
        </mesh>
      ))}
      {[-6.7, 6.7].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, 0]}>
          <planeGeometry args={[0.22, 180]} />
          <meshBasicMaterial color="#d9e7ca" />
        </mesh>
      ))}
      {Array.from({ length: 36 }, (_, i) => {
        const x = (i % 2 ? -1 : 1) * (12 + ((i * 7) % 30));
        const z = i * 5 - 85;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 1, 0]}>
              <cylinderGeometry args={[0.22, 0.35, 2, 5]} />
              <meshStandardMaterial color="#6e6852" />
            </mesh>
            <mesh position={[0, 3.2, 0]} castShadow>
              <coneGeometry args={[2, 4, 6]} />
              <meshStandardMaterial color={i % 3 ? "#2f6d61" : "#59836b"} />
            </mesh>
          </group>
        );
      })}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 45, 5, -60]}>
          <coneGeometry args={[23, 22, 5]} />
          <meshStandardMaterial color="#63857e" />
        </mesh>
      ))}
      <group position={[0, 0, -28]}>
        <mesh position={[-7.4, 3, 0]}>
          <boxGeometry args={[0.5, 6, 0.6]} />
          <meshStandardMaterial color="#def47b" />
        </mesh>
        <mesh position={[7.4, 3, 0]}>
          <boxGeometry args={[0.5, 6, 0.6]} />
          <meshStandardMaterial color="#def47b" />
        </mesh>
        <mesh position={[0, 6, 0]}>
          <boxGeometry args={[15.3, 0.5, 0.6]} />
          <meshStandardMaterial color="#def47b" />
        </mesh>
      </group>
      {[
        [-4, 1, -16],
        [4, 1, -45],
      ].map(([x, y, z], i) => (
        <RigidBody key={i} position={[x, y, z]} colliders="cuboid">
          <mesh castShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#f09c66" />
          </mesh>
        </RigidBody>
      ))}
    </group>
  );
}
