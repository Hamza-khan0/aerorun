import { useLayoutEffect, useRef } from "react";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { Color, InstancedMesh, Object3D } from "three";
import { trackSample, trackSegments } from "./track";
const barriers = Array.from({ length: trackSegments }, (_, i) =>
  [-1, 1].map((side) => {
    const a = trackSample(i, side * 6.8),
      b = trackSample(i + 1, side * 6.8);
    return {
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      yaw: Math.atan2(b.x - a.x, b.z - a.z),
      length: Math.hypot(b.x - a.x, b.z - a.z) + 0.25,
      color: i % 4 < 2 ? "#fff0be" : "#ef8d6b",
    };
  }),
)
  .flat()
  .filter(
    (b) =>
      !(b.x > 3 && b.x < 10 && b.z > 2 && b.z < 24) &&
      !(Math.abs(b.x) < 10 && b.z < -22) &&
      !(Math.abs(b.z) < 10),
  );
/** One draw call for all barriers; one fixed body with simple box colliders. */
export function TrackBarriers() {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const o = new Object3D();
    barriers.forEach((b, i) => {
      o.position.set(b.x, 0.9, b.z);
      o.rotation.set(0, b.yaw, 0);
      o.scale.set(0.4, 1.8, b.length);
      o.updateMatrix();
      mesh.current!.setMatrixAt(i, o.matrix);
      mesh.current!.setColorAt(i, new Color(b.color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, []);
  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, barriers.length]}
        receiveShadow
      >
        <boxGeometry />
        <meshStandardMaterial />
      </instancedMesh>
      <RigidBody type="fixed" colliders={false}>
        {barriers.map((b, i) => (
          <CuboidCollider
            key={i}
            args={[0.2, 0.9, b.length / 2]}
            position={[b.x, 0.9, b.z]}
            rotation={[0, b.yaw, 0]}
            collisionGroups={0x0002ffff}
            friction={0.2}
            restitution={0.05}
          />
        ))}
      </RigidBody>
    </>
  );
}
