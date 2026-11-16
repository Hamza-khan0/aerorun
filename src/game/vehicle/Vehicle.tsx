import { useEffect, useRef } from "react";
import {
  RigidBody,
  CuboidCollider,
  useBeforePhysicsStep,
  useAfterPhysicsStep,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import { useFrame } from "@react-three/fiber";
import { Group, Quaternion, Vector3 } from "three";
import { controls } from "../input/controls";
import { vehiclePose, recovery } from "./state";
import { vehicleTuning as t, wheelMounts } from "./tuning";
import type { DynamicRayCastVehicleController } from "@dimforge/rapier3d-compat";
import { physicsConfig } from "../config";
function CarModel() {
  const wheels = useRef<(Group | null)[]>([]);
  useFrame(() => {
    wheels.current.forEach((wheel, i) => {
      if (!wheel) return;
      wheel.position.y = wheelMounts[i].y - vehiclePose.wheelTravel[i];
      wheel.rotation.y = i < 2 ? vehiclePose.steer : 0;
      wheel.children[0].rotation.x = vehiclePose.wheelSpin[i];
    });
  });
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[1.65, 0.42, 3.25]} />
        <meshStandardMaterial color="#edff71" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.42, -0.1]} castShadow>
        <boxGeometry args={[1.35, 0.5, 1.5]} />
        <meshStandardMaterial color="#193d48" />
      </mesh>
      <mesh position={[0, 0.15, -1.45]}>
        <boxGeometry args={[1.7, 0.18, 0.4]} />
        <meshStandardMaterial color="#d6ec68" />
      </mesh>
      <mesh position={[0, 0.36, 1.35]}>
        <boxGeometry args={[1.85, 0.12, 0.35]} />
        <meshStandardMaterial color="#25434a" />
      </mesh>
      {wheelMounts.map((p, i) => (
        <group
          key={i}
          position={[p.x, p.y - t.suspensionLength, p.z]}
          ref={(el) => {
            wheels.current[i] = el;
          }}
        >
          <group>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry
                args={[t.wheelRadius, t.wheelRadius, 0.25, 12]}
              />
              <meshStandardMaterial color="#172c34" />
            </mesh>
            <mesh
              position={[Math.sign(p.x) * 0.14, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.18, 0.18, 0.02, 6]} />
              <meshStandardMaterial color="#bdccc0" />
            </mesh>
          </group>
        </group>
      ))}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.04, -1.64]}>
          <boxGeometry args={[0.35, 0.12, 0.03]} />
          <meshBasicMaterial color="#f5fff4" />
        </mesh>
      ))}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.04, 1.64]}>
          <boxGeometry args={[0.35, 0.1, 0.03]} />
          <meshBasicMaterial color="#ff795e" />
        </mesh>
      ))}
    </group>
  );
}
export function Vehicle({ active }: { active: boolean }) {
  const body = useRef<RapierRigidBody>(null);
  const controller = useRef<DynamicRayCastVehicleController | null>(null);
  const { world, rapier } = useRapier();
  const forward = useRef(new Vector3());
  const rotation = useRef(new Quaternion());
  const up = useRef(new Vector3());
  const reset = () => {
    const rb = body.current;
    if (!rb) return;
    rb.setTranslation(t.spawn, true);
    rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
    controls.clear();
    Object.assign(vehiclePose, {
      ...t.spawn,
      yaw: 0,
      speed: 0,
      steer: 0,
      throttle: 0,
      brake: 0,
      contacts: 0,
      tick: vehiclePose.tick + 1,
      upY: up.current.y,
      resetVersion: vehiclePose.resetVersion + 1,
    });
  };
  useEffect(() => {
    const rb = body.current;
    if (!rb) return;
    const c = world.createVehicleController(rb);
    controller.current = c;
    c.indexUpAxis = 1;
    c.setIndexForwardAxis = 2;
    wheelMounts.forEach((p) => {
      c.addWheel(
        p,
        { x: 0, y: -1, z: 0 },
        { x: -1, y: 0, z: 0 },
        t.suspensionLength,
        t.wheelRadius,
      );
      const i = c.numWheels() - 1;
      c.setWheelSuspensionStiffness(i, t.suspensionStiffness);
      c.setWheelSuspensionCompression(i, t.suspensionCompression);
      c.setWheelSuspensionRelaxation(i, t.suspensionRelaxation);
      c.setWheelMaxSuspensionTravel(i, 0.24);
      c.setWheelMaxSuspensionForce(i, 10000);
      c.setWheelFrictionSlip(i, t.frictionSlip);
      c.setWheelSideFrictionStiffness(i, t.sideGrip);
    });
    return () => {
      world.removeVehicleController(c);
      controller.current = null;
    };
  }, [world]);
  useBeforePhysicsStep(() => {
    const rb = body.current,
      c = controller.current;
    if (!rb || !c || !active) return;
    const p = rb.translation();
    if (
      recovery.consume() ||
      p.y < -8 ||
      Math.abs(p.x) > 98 ||
      Math.abs(p.z) > 98
    ) {
      reset();
      return;
    }
    const dt = physicsConfig.step,
      input = controls.read(),
      speed = vehiclePose.speed;
    vehiclePose.throttle +=
      (input.throttle - vehiclePose.throttle) *
      (1 - Math.exp(-t.throttleResponse * dt));
    const steerLimit =
      t.maxSteer +
      (t.highSpeedSteer - t.maxSteer) *
        Math.min(1, Math.abs(speed) / t.maxSpeed);
    vehiclePose.steer +=
      (-input.steer * steerLimit - vehiclePose.steer) *
      (1 - Math.exp(-t.steerResponse * dt));
    // A deliberate reverse input is separate from braking: never flip direction on a held brake.
    const demand = vehiclePose.throttle - input.reverse;
    const opposing =
      (demand > 0.05 && speed < -0.5) || (demand < -0.05 && speed > 0.5);
    const braking = input.brake > 0 || opposing;
    let force = braking
      ? 0
      : demand >= 0
        ? demand *
          t.engineForce *
          Math.max(0, 1 - (Math.max(0, speed) / t.maxSpeed) ** 2)
        : demand *
          t.reverseForce *
          Math.max(0, 1 - (Math.min(0, speed) / t.maxReverseSpeed) ** 2);
    if (vehiclePose.contacts === 0) force = 0;
    for (let i = 0; i < 4; i++) {
      c.setWheelSteering(i, i < 2 ? vehiclePose.steer : 0);
      c.setWheelEngineForce(i, -force / 4);
      c.setWheelBrake(i, braking ? t.brakeImpulse : t.rollingImpulse);
    }
    c.updateVehicle(
      dt,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      0x00010001, // Wheels contact drivable surfaces, not barrier/obstacle tops (group 2).
      (collider) => collider.parent()?.handle !== rb.handle,
    );
    vehiclePose.brake = Number(braking);
  });
  useAfterPhysicsStep(() => {
    const rb = body.current,
      c = controller.current;
    if (!rb || !c) return;
    const p = rb.translation(),
      q = rb.rotation(),
      v = rb.linvel();
    rotation.current.set(q.x, q.y, q.z, q.w);
    forward.current.set(0, 0, -1).applyQuaternion(rotation.current);
    up.current.set(0, 1, 0).applyQuaternion(rotation.current);
    const f = forward.current;
    Object.assign(vehiclePose, {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: Math.atan2(-f.x, -f.z),
      speed: v.x * f.x + v.y * f.y + v.z * f.z,
      contacts: 0,
      tick: vehiclePose.tick + 1,
      upY: up.current.y,
    });
    for (let i = 0; i < 4; i++) {
      vehiclePose.contacts += Number(c.wheelIsInContact(i));
      vehiclePose.wheelTravel[i] =
        c.wheelSuspensionLength(i) ?? t.suspensionLength;
      vehiclePose.wheelSpin[i] -=
        (vehiclePose.speed * physicsConfig.step) / t.wheelRadius;
    }
  });
  return (
    <RigidBody
      ref={body}
      position={[t.spawn.x, t.spawn.y, t.spawn.z]}
      colliders={false}
      angularDamping={t.angularDamping}
      linearDamping={0.08}
      ccd
      canSleep={false}
      enabledRotations={[false, true, false]}
    >
      <CuboidCollider
        args={[0.78, 0.23, 1.55]}
        position={[0, -0.08, 0]}
        mass={t.mass}
        friction={0.3}
        restitution={0.03}
      />
      <CarModel />
    </RigidBody>
  );
}
