import { useSurfaces } from "../art/SurfaceLibrary";
import { useMemo, useEffect } from "react";
import { RigidBody } from "@react-three/rapier";
import {
  BufferGeometry,
  Float32BufferAttribute,
  CircleGeometry,
  PlaneGeometry,
} from "three";
function Ramp({
  x,
  z,
  width,
  length,
  height,
  reverse = false,
}: {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  reverse?: boolean;
}) {
  const maps = useSurfaces();
  const geometry = useMemo(() => {
    const w = width / 2,
      l = length / 2,
      g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute(
        [
          -w,
          -0.15,
          -l,
          w,
          -0.15,
          -l,
          -w,
          -0.15,
          l,
          w,
          -0.15,
          l,
          -w,
          height,
          -l,
          w,
          height,
          -l,
          -w,
          0,
          l,
          w,
          0,
          l,
        ],
        3,
      ),
    );
    g.setIndex([
      0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
      4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
    ]);
    const indices = g.getIndex()!;
    for (let i = 0; i < indices.count; i += 3) {
      const b = indices.getX(i + 1);
      indices.setX(i + 1, indices.getX(i + 2));
      indices.setX(i + 2, b);
    }
    const p = g.attributes.position;
    g.setAttribute(
      "uv",
      new Float32BufferAttribute(
        Array.from({ length: p.count }, (_, i) => [
          p.getX(i) / 6,
          p.getZ(i) / 6,
        ]).flat(),
        2,
      ),
    );
    g.computeVertexNormals();
    return g;
  }, [width, length, height]);
  return (
    <RigidBody
      type="fixed"
      colliders="hull"
      position={[x, 0, z]}
      rotation={[0, reverse ? Math.PI : 0, 0]}
    >
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial map={maps.asphalt} roughness={0.95} />
      </mesh>
    </RigidBody>
  );
}
export function StuntArea() {
  const maps = useSurfaces();
  const pads = useMemo(
    () =>
      [new CircleGeometry(17, 40), new PlaneGeometry(28, 16)].map((g, i) => {
        const p = g.attributes.position;
        for (let j = 0; j < p.count; j++)
          g.attributes.uv.setXY(
            j,
            (p.getX(j) + (i ? 14 : 28)) / 6,
            (12 - p.getY(j)) / 6,
          );
        return g;
      }),
    [],
  );
  useEffect(() => () => pads.forEach((g) => g.dispose()), [pads]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[28, 0.03, 12]}>
        <primitive attach="geometry" object={pads[0]} dispose={null} />
        <meshStandardMaterial map={maps.asphalt} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[14, 0.032, 12]}>
        <primitive attach="geometry" object={pads[1]} dispose={null} />
        <meshStandardMaterial map={maps.asphalt} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[28, 0.04, 12]}>
        <ringGeometry args={[12.8, 13, 40]} />
        <meshBasicMaterial color="#fff0be" />
      </mesh>
      <Ramp x={0} z={-18} width={9} length={8} height={1} />
      <Ramp x={30} z={-5} width={10} length={12} height={2} />
      <RigidBody type="fixed" colliders="cuboid" position={[30, 1.9, -17]}>
        <mesh receiveShadow>
          <boxGeometry args={[10, 0.2, 12]} />
          <meshStandardMaterial map={maps.asphalt} roughness={0.95} />
        </mesh>
      </RigidBody>
      <Ramp x={30} z={-29} width={10} length={12} height={2} reverse />
      {[
        [-7, 5],
        [45, 23],
        [19, -2],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1, z]}>
          <coneGeometry args={[0.35, 1.5, 8]} />
          <meshStandardMaterial color="#eeaa68" />
        </mesh>
      ))}
    </group>
  );
}
