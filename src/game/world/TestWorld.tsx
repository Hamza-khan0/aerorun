import { useSurfaces } from "../art/SurfaceLibrary";
import { useMemo, useEffect } from "react";
import { RigidBody } from "@react-three/rapier";
import { makeRoad } from "./track";
import { StuntArea } from "./StuntArea";
import { TrackBarriers } from "./TrackBarriers";
import { SunskipScenery } from "../art/SunskipScenery";
import { RaceGate } from "../art/RaceGate";
import { TrackMarkings } from "./TrackMarkings";
export function TestWorld() {
  const maps = useSurfaces();
  const road = useMemo(() => makeRoad(), []);
  const shoulder = useMemo(() => makeRoad(14, 0.012), []);
  useEffect(
    () => () => {
      road.dispose();
      shoulder.dispose();
    },
    [road, shoulder],
  );
  return (
    <group>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial map={maps.asphalt} roughness={0.92} side={2} />
      </mesh>
      <mesh geometry={shoulder} receiveShadow>
        <meshStandardMaterial color="#aaa99c" side={2} />
      </mesh>
      <TrackMarkings />
      <TrackBarriers />
      <StuntArea />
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
      <SunskipScenery />
      <RaceGate />
    </group>
  );
}
