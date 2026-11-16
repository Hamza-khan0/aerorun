import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, InstancedMesh, Object3D } from "three";
import { vehiclePose as p } from "../vehicle/state";
import { drivingSettings as settings } from "../settings/settings";
import { useVisualQuality } from "../art/qualityContext";
import { qualityPresets } from "../config";
const capacity = 64;
export function DrivingEffects() {
  const { quality, scale } = useVisualQuality(),
    limit = Math.max(8, Math.round(qualityPresets[quality].particles * scale)),
    skidLimit = quality === "low" ? 32 : quality === "medium" ? 56 : 80;
  const smoke = useRef<InstancedMesh>(null),
    marks = useRef<InstancedMesh>(null),
    dummy = useRef(new Object3D()),
    color = useRef(new Color());
  const pool = useRef(
      Array.from({ length: capacity }, () => ({
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        age: 0,
        kind: 0,
      })),
    ),
    skid = useRef(
      Array.from({ length: 80 }, () => ({ x: 0, y: 0, z: 0, yaw: 0, life: 0 })),
    );
  const state = useRef({
    index: 0,
    mark: 0,
    timer: 0,
    lastLanding: 0,
    lastCollision: 0,
    reset: -1,
  });
  useFrame((_, delta) => {
    if (!smoke.current || !marks.current) return;
    const dt = Math.min(delta, 0.1),
      s = state.current,
      d = dummy.current,
      enabled = settings.effects > 0;
    if (s.reset !== p.resetVersion) {
      pool.current.forEach((v) => (v.life = 0));
      skid.current.forEach((v) => (v.life = 0));
      s.reset = p.resetVersion;
      s.lastLanding = p.landingCount;
      s.lastCollision = p.collisionSerial;
    }
    s.timer += dt;
    const landing = s.lastLanding !== p.landingCount,
      collision = s.lastCollision !== p.collisionSerial;
    s.lastLanding = p.landingCount;
    s.lastCollision = p.collisionSerial;
    const drifting = p.drifting && p.contacts > 0,
      braking = p.braking && Math.abs(p.speed) > 7,
      jet = p.jetPower > 0.3 || p.boost > 0.2;
    if (
      enabled &&
      (drifting || braking || landing || collision || jet) &&
      (landing ||
        collision ||
        s.timer > 0.1 / Math.max(0.25, settings.effects * scale))
    ) {
      s.timer = 0;
      const count =
        collision || landing ? Math.min(10, 4 + Math.floor(p.impact * 6)) : 2;
      for (let i = 0; i < count; i++) {
        const index = s.index++ % limit,
          v = pool.current[index],
          side = i % 2 ? -1 : 1,
          angle = index * 2.4;
        v.kind = collision ? 3 : landing ? 1 : jet && !drifting ? 2 : 0;
        v.x = p.x + Math.cos(p.yaw) * side * 0.85 + Math.sin(p.yaw);
        v.z = p.z - Math.sin(p.yaw) * side * 0.85 + Math.cos(p.yaw);
        v.y = p.y - 0.4;
        v.age = 0;
        v.life =
          (v.kind === 3 ? 0.35 : v.kind === 2 ? 0.25 : 0.7) *
          (0.5 + settings.effects * 0.5);
        v.vx = v.kind === 3 ? Math.cos(angle) * 3 : Math.cos(angle) * 0.5;
        v.vz = v.kind === 3 ? Math.sin(angle) * 3 : Math.sin(angle) * 0.5;
        v.vy = v.kind === 3 ? 2 : landing ? 0.8 : 0.5;
        smoke.current.setColorAt(
          index,
          color.current.set(
            v.kind === 3
              ? "#ffd080"
              : v.kind === 2
                ? "#8debf0"
                : landing
                  ? "#d0c5a4"
                  : "#e5edda",
          ),
        );
        if ((drifting || braking) && p.contacts > 0 && i < 2) {
          const m = skid.current[s.mark++ % skidLimit];
          m.x = v.x;
          m.z = v.z;
          m.y = p.y - p.groundClearance + 0.045;
          m.yaw = p.yaw;
          m.life = 6;
        }
      }
      if (smoke.current.instanceColor)
        smoke.current.instanceColor.needsUpdate = true;
    }
    pool.current.forEach((v, i) => {
      v.life = Math.max(0, v.life - dt);
      v.age += dt;
      v.x += v.vx * dt;
      v.z += v.vz * dt;
      v.y += v.vy * dt;
      if (v.kind === 3) v.vy -= 8 * dt;
      d.position.set(v.x, v.y, v.z);
      d.rotation.set(0, 0, 0);
      const size =
        enabled && i < limit && v.life > 0
          ? (v.kind === 3 ? 0.065 : v.kind === 2 ? 0.09 : 0.15 + v.age * 0.6) *
            Math.min(1, v.life * 7)
          : 0;
      d.scale.setScalar(size);
      d.updateMatrix();
      smoke.current!.setMatrixAt(i, d.matrix);
    });
    smoke.current.instanceMatrix.needsUpdate = true;
    skid.current.forEach((v, i) => {
      v.life = Math.max(0, v.life - dt);
      d.position.set(v.x, v.y, v.z);
      d.rotation.set(-Math.PI / 2, 0, -v.yaw);
      d.scale.set(
        enabled && i < skidLimit && v.life > 0 ? 0.18 : 0,
        0.65 * Math.min(1, v.life),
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
          color="white"
          transparent
          opacity={0.55}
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
          color="#243d52"
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
}
