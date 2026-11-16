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
import { advanceArcade, createArcadeState } from "./arcade";
import { arcadeTuning as a } from "./arcadeTuning";
import { drivingSettings } from "../settings/settings";
import { BoostExhaust } from "./BoostExhaust";
import { TransformingWings } from "../flight/TransformingWings";
import { advanceFlight, createFlightState } from "../flight/stateMachine";
import { applyFlightForces } from "../flight/forces";
import { aerialRings, crossesRing } from "../flight/checkpoints";
import { flightTuning } from "../flight/tuning";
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
      <BoostExhaust />
      <TransformingWings />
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
  const body = useRef<RapierRigidBody>(null),
    controller = useRef<DynamicRayCastVehicleController | null>(null);
  const { world, rapier } = useRapier();
  const forward = useRef(new Vector3()),
    rotation = useRef(new Quaternion()),
    up = useRef(new Vector3()),
    right = useRef(new Vector3());
  const previous = useRef({ grounded: false, vertical: 0 });
  const checkpointPrevious = useRef({
    x: t.spawn.x,
    y: t.spawn.y,
    z: t.spawn.z,
  });
  const reset = () => {
    const rb = body.current;
    if (!rb) return;
    rb.setTranslation(recovery.spawn(), true);
    rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
    controls.clear();
    Object.assign(
      vehiclePose,
      createArcadeState(),
      createFlightState(),
      recovery.spawn(),
      {
        yaw: 0,
        speed: 0,
        verticalSpeed: 0,
        steer: 0,
        throttle: 0,
        brake: 0,
        contacts: 0,
        upY: 1,
        motion: "recovery",
        resetVersion: vehiclePose.resetVersion + 1,
      },
    );
    previous.current = { grounded: false, vertical: 0 };
    checkpointPrevious.current = { ...recovery.spawn() };
  };
  useEffect(() => {
    if (!active) {
      vehiclePose.throttle = 0;
      vehiclePose.boost = 0;
      vehiclePose.boosting = false;
    }
  }, [active]);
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
      c = controller.current,
      p = vehiclePose;
    if (!rb || !c || !active) return;
    const pos = rb.translation();
    if (
      recovery.consume() ||
      pos.y < -8 ||
      Math.abs(pos.x) >
        (p.flightPhase === "driving" ? 98 : flightTuning.recoveryBoundary) ||
      Math.abs(pos.z) >
        (p.flightPhase === "driving" ? 98 : flightTuning.recoveryBoundary) ||
      pos.y > 90 ||
      !Number.isFinite(pos.x) ||
      !Number.isFinite(pos.z) ||
      !Number.isFinite(pos.y)
    ) {
      reset();
      return;
    }
    const dt = physicsConfig.step,
      input = controls.sample(),
      speed = p.speed,
      grounded = p.contacts >= 2 && p.upY > 0.35;
    const powered = advanceFlight(
      p,
      {
        y: pos.y,
        speed,
        vertical: rb.linvel().y,
        contacts: p.contacts,
        up: p.upY,
        clearance: p.groundClearance,
      },
      input.transform,
      dt,
    );
    if (powered && flightTuning.limitAssistEnergy && p.flightFuel <= 0)
      input.boost = false;
    const jump = advanceArcade(
      p,
      input,
      speed,
      grounded ? p.contacts : 0,
      dt,
      powered,
    );
    p.throttle +=
      (input.throttle - p.throttle) * (1 - Math.exp(-t.throttleResponse * dt));
    const maxSpeed = t.maxSpeed + (a.boostSpeed - t.maxSpeed) * p.boost;
    const speedRatio = Math.min(1, Math.abs(speed) / maxSpeed);
    const steerLimit =
      (t.maxSteer + (t.highSpeedSteer - t.maxSteer) * speedRatio) *
      drivingSettings.steering;
    p.steer +=
      (-input.steer * steerLimit - p.steer) *
      (1 - Math.exp(-(t.steerResponse - speedRatio * 2) * dt));
    const demand = p.throttle - input.reverse,
      opposing =
        (demand > 0.05 && speed < -0.5) || (demand < -0.05 && speed > 0.5),
      braking = input.brake > 0 || opposing;
    let force = braking
      ? 0
      : demand >= 0
        ? demand *
          t.engineForce *
          (1 + (a.boostForce - 1) * p.boost) *
          Math.max(0, 1 - (Math.max(0, speed) / maxSpeed) ** 2)
        : demand *
          t.reverseForce *
          Math.max(0, 1 - (Math.min(0, speed) / t.maxReverseSpeed) ** 2);
    if (!grounded || jump || powered || p.flightPhase === "crashed") force = 0;
    for (let i = 0; i < 4; i++) {
      const rear = i >= 2,
        grip = rear ? 1 - (1 - a.driftGrip) * p.drift : 1 - p.drift * 0.15;
      c.setWheelFrictionSlip(i, t.frictionSlip * grip);
      c.setWheelSideFrictionStiffness(
        i,
        t.sideGrip * (rear ? 1 - (1 - a.driftRearSideGrip) * p.drift : 1),
      );
      c.setWheelSteering(i, i < 2 ? p.steer : 0);
      c.setWheelEngineForce(i, -force / 4);
      c.setWheelBrake(
        i,
        braking
          ? t.brakeImpulse
          : rear && input.handbrake
            ? 0.8
            : t.rollingImpulse,
      );
    }
    c.updateVehicle(
      dt,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      0x00010001,
      (col) => col.parent()?.handle !== rb.handle,
    );
    p.brake = Number(braking);
    p.braking = braking;
    if (powered) {
      applyFlightForces(
        rb,
        p,
        input,
        forward.current,
        right.current,
        up.current,
        p.boost,
        drivingSettings,
        dt,
      );
      return;
    }
    const av = rb.angvel(),
      u = up.current;
    const gain = grounded ? a.groundStability : a.airStability,
      damp = grounded ? a.groundDamping : a.airDamping;
    // Soft upright torque preserves real pitch/roll and crash response instead of locking axes.
    let tx = -u.z * gain - av.x * damp,
      tz = u.x * gain - av.z * damp;
    let ty = 0;
    if (!grounded) {
      const r = right.current,
        f = forward.current;
      tx +=
        r.x *
          (input.pitch || (input.reverse - input.throttle) * 0.5) *
          a.airPitch +
        f.x * input.roll * a.airRoll;
      tz +=
        r.z *
          (input.pitch || (input.reverse - input.throttle) * 0.5) *
          a.airPitch +
        f.z * input.roll * a.airRoll;
      ty = -input.steer * a.airYaw - av.y * 0.5;
    } else if (p.drift > 0.1) {
      const target = -input.steer * Math.min(1.4, Math.abs(speed) / 9);
      ty = (target - av.y) * a.driftYaw * p.drift;
    }
    rb.applyTorqueImpulse(
      { x: tx * t.mass * dt, y: ty * t.mass * dt, z: tz * t.mass * dt },
      true,
    );
    if (jump) {
      rb.applyImpulse(
        {
          x: 0,
          y: t.mass * (a.jumpSpeed + Math.min(1, Math.abs(speed) / 25)),
          z: 0,
        },
        true,
      );
      p.contacts = 0;
    }
  });
  useAfterPhysicsStep(() => {
    const rb = body.current,
      c = controller.current,
      p = vehiclePose;
    if (!rb || !c) return;
    const pos = rb.translation(),
      q = rb.rotation(),
      v = rb.linvel();
    rotation.current.set(q.x, q.y, q.z, q.w);
    forward.current.set(0, 0, -1).applyQuaternion(rotation.current);
    right.current.set(1, 0, 0).applyQuaternion(rotation.current);
    up.current.set(0, 1, 0).applyQuaternion(rotation.current);
    const f = forward.current,
      r = right.current;
    const oldSpeed = p.speed;
    Object.assign(p, {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw: Math.atan2(-f.x, -f.z),
      speed: v.x * f.x + v.y * f.y + v.z * f.z,
      verticalSpeed: v.y,
      altitude: pos.y,
      bodyHandle: rb.handle,
      contacts: 0,
      tick: p.tick + 1,
      upY: up.current.y,
      pitchAngle: Math.asin(Math.max(-1, Math.min(1, f.y))),
      bankAngle: Math.atan2(-r.y, up.current.y),
    });
    for (let i = 0; i < 4; i++) {
      p.contacts += Number(c.wheelIsInContact(i));
      p.wheelTravel[i] = c.wheelSuspensionLength(i) ?? t.suspensionLength;
      p.wheelSpin[i] =
        (p.wheelSpin[i] - (p.speed * physicsConfig.step) / t.wheelRadius) %
        (Math.PI * 2);
    }
    const grounded =
      p.contacts >= 2 && p.upY > 0.35 && !(p.motion === "jumping" && v.y > 1);
    const groundHit = world.castRay(
      new rapier.Ray(pos, { x: 0, y: -1, z: 0 }),
      100,
      true,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      rb,
    );
    p.groundClearance = groundHit?.timeOfImpact ?? 100;
    if (
      p.flightPhase !== "driving" &&
      p.flightPhase !== "crashed" &&
      p.upY < 0.2 &&
      p.groundClearance < 1.2
    ) {
      p.flightPhase = "crashed";
      p.jetPower = 0;
      p.landingType = "crash";
      p.flightMessage = "Inverted landing · RESET to recover";
    }
    if (p.flightPhase !== "driving" && p.groundClearance < 1.2 && p.upY < 0.2) {
      p.flightPhase = "crashed";
      p.jetPower = 0;
      p.flightMessage = "Overturned · press RESET to recover";
    }
    p.slipAngle = Math.atan2(
      v.x * r.x + v.y * r.y + v.z * r.z,
      Math.max(1, Math.abs(p.speed)),
    );
    if (grounded && !previous.current.grounded && p.airSeconds > 0.08) {
      if (p.flightPhase !== "driving") {
        p.landingType =
          p.upY < 0.3 || previous.current.vertical < -12
            ? "crash"
            : p.upY < 0.7 || previous.current.vertical < -6
              ? "rough"
              : "safe";
        if (p.landingType === "crash") {
          p.flightPhase = "crashed";
          p.jetPower = 0;
          p.flightMessage = "Crash · press RESET to recover";
        }
      }
      p.landingTimer = a.landingDuration;
      p.landingCount++;
      p.impact = Math.min(1, Math.abs(previous.current.vertical) / 10);
      if (v.y < 0)
        rb.applyImpulse(
          { x: 0, y: -v.y * t.mass * a.landingDamping, z: 0 },
          true,
        );
    }
    if (grounded) {
      p.airSeconds = 0;
      p.motion = p.landingTimer > 0 ? "landing" : "grounded";
    } else {
      p.airSeconds += physicsConfig.step;
      p.airborneTicks++;
      p.minAirUpY = Math.min(p.minAirUpY, p.upY);
      p.motion =
        p.airSeconds < 0.12 && p.motion === "jumping" ? "jumping" : "airborne";
    }
    if (Math.abs(oldSpeed - p.speed) > 4 && !p.braking)
      p.impact = Math.max(p.impact, 0.65);
    previous.current.grounded = grounded;
    p.maxHeight = Math.max(p.maxHeight, p.y);
    previous.current.vertical = v.y;
    if (
      p.wingDeployment > 0.95 &&
      p.flightPhase !== "crashed" &&
      crossesRing(
        checkpointPrevious.current,
        pos,
        aerialRings[p.checkpointIndex],
      )
    ) {
      p.checkpointIndex++;
      p.nitro = Math.min(100, p.nitro + 15);
      p.flightFuel = Math.min(100, p.flightFuel + 15);
      if (p.checkpointIndex >= aerialRings.length) {
        p.checkpointIndex = 0;
        p.checkpointLaps++;
      }
    }
    checkpointPrevious.current.x = pos.x;
    checkpointPrevious.current.y = pos.y;
    checkpointPrevious.current.z = pos.z;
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
      onCollisionEnter={() => {
        if (Math.abs(vehiclePose.speed) > 2) {
          vehiclePose.impact = 0.7;
          vehiclePose.collisionSerial++;
        }
      }}
    >
      <CuboidCollider
        args={[0.78, 0.23, 1.55]}
        position={[0, -0.22, 0]}
        mass={t.mass}
        friction={0.3}
        restitution={0.02}
      />
      <CarModel />
    </RigidBody>
  );
}
