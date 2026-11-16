import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { InstancedMesh, Object3D } from "three";
import { vehiclePose as p } from "../vehicle/state";
import { drivingSettings as settings } from "../settings/settings";
const capacity = 48;
export function DrivingEffects() {
  const smoke = useRef<InstancedMesh>(null),
    marks = useRef<InstancedMesh>(null);
  const pool = useRef(
    Array.from({ length: capacity }, () => ({
      x: 0,
      y: -100,
      z: 0,
      life: 0,
      age: 0,
    })),
  );
  const skid = useRef(
    Array.from({ length: 80 }, () => ({ x: 0, z: 0, yaw: 0, life: 0 })),
  );
  const state = useRef({
    index: 0,
    mark: 0,
    timer: 0,
    lastLanding: 0,
    reset: -1,
  });
  const dummy = useRef(new Object3D());
  useFrame((_, delta) => {
    if (!smoke.current || !marks.current) return;
    const dt = Math.min(delta, 0.1),
      s = state.current,
      d = dummy.current;
    const enabled = settings.effects > 0;
    if (s.reset !== p.resetVersion) {
      pool.current.forEach((v) => (v.life = 0));
      skid.current.forEach((v) => (v.life = 0));
      s.reset = p.resetVersion;
    }
    s.timer += dt;
    const landing = s.lastLanding !== p.landingCount;
    s.lastLanding = p.landingCount;
    if (
      enabled &&
      ((p.drifting && p.contacts > 0) ||
        landing ||
        p.boost > 0.2 ||
        p.jetPower > 0.3) &&
      s.timer > 0.05
    ) {
      s.timer = 0;
      for (const side of [-1, 1]) {
        const v = pool.current[s.index++ % capacity];
        v.x = p.x + Math.cos(p.yaw) * side * 0.85 + Math.sin(p.yaw);
        v.z = p.z - Math.sin(p.yaw) * side * 0.85 + Math.cos(p.yaw);
        v.y = p.y - 0.4;
        v.life = 0.6 * settings.effects;
        v.age = 0;
        if (p.drifting && p.contacts > 0) {
          const m = skid.current[s.mark++ % 80];
          m.x = v.x;
          m.z = v.z;
          m.yaw = p.yaw;
          m.life = 6;
        }
      }
    }
    pool.current.forEach((v, i) => {
      v.life = Math.max(0, v.life - dt);
      v.age += dt;
      d.position.set(v.x, v.y + v.age * 0.7, v.z);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(
        enabled && v.life > 0
          ? (v.age * 0.6 + 0.12) * Math.min(1, v.life * 5)
          : 0,
      );
      d.updateMatrix();
      smoke.current!.setMatrixAt(i, d.matrix);
    });
    smoke.current.instanceMatrix.needsUpdate = true;
    skid.current.forEach((v, i) => {
      v.life = Math.max(0, v.life - dt);
      d.position.set(v.x, 0.04, v.z);
      d.rotation.set(-Math.PI / 2, 0, -v.yaw);
      d.scale.set(
        enabled && v.life > 0 ? 0.16 : 0,
        0.5 * Math.min(1, v.life),
        1,
      );
      d.updateMatrix();
      marks.current!.setMatrixAt(i, d.matrix);
    });
    marks.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh
        ref={smoke}
        args={[undefined, undefined, capacity]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color="#c9d3bf"
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={marks}
        args={[undefined, undefined, 80]}
        frustumCulled={false}
      >
        <planeGeometry />
        <meshBasicMaterial
          color="#253e3a"
          transparent
          opacity={0.4}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}
