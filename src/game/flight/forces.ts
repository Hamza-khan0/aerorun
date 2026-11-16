import type { RapierRigidBody } from "@react-three/rapier";
import type { Vector3 } from "three";
import type { ControlFrame } from "../input/controls";
import type { FlightState } from "./stateMachine";
import { flightTuning as t } from "./tuning";
import { vehicleTuning } from "../vehicle/tuning";
export interface FlightAssists {
  autoLevel: boolean;
  altitudeHold: boolean;
  landingAssist: boolean;
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** Only impulses proportional to the fixed dt: no teleports, rotation assignment or velocity resets. */
export function applyFlightForces(
  rb: RapierRigidBody,
  s: FlightState,
  controls: ControlFrame,
  forward: Vector3,
  right: Vector3,
  up: Vector3,
  boostInput: number,
  assists: FlightAssists,
  dt: number,
) {
  const boost = t.limitAssistEnergy && s.flightFuel <= 0 ? 0 : boostInput;
  const pos = rb.translation(),
    v = rb.linvel(),
    av = rb.angvel(),
    mass = vehicleTuning.mass;
  const horizontal = Math.hypot(forward.x, forward.z) || 1,
    fx = forward.x / horizontal,
    fz = forward.z / horizontal;
  const horizontalSpeed = Math.hypot(v.x, v.z),
    forwardSpeed = v.x * fx + v.z * fz;
  const landing = s.flightPhase === "descending" || s.flightPhase === "landing";
  const climb =
    (t.limitAssistEnergy && s.flightFuel <= 0 ? 0 : controls.ascend) -
    controls.descend;
  if (!landing && s.flightPhase !== "takeoff") {
    if (climb !== 0)
      s.flightTargetAltitude = clamp(
        s.flightTargetAltitude +
          climb * (climb > 0 ? t.ascent : t.descent) * dt,
        2,
        t.maxAltitude - 4,
      );
    else if (!assists.altitudeHold) s.flightTargetAltitude = pos.y;
  }
  let targetVertical = landing
    ? -t.landingDescent
    : clamp((s.flightTargetAltitude - pos.y) * 1.8, -t.descent, t.ascent);
  if (!landing && !assists.altitudeHold && s.flightPhase !== "takeoff")
    targetVertical =
      climb * (climb > 0 ? t.ascent : t.descent) +
      forward.y * horizontalSpeed * 0.3;
  if (landing && assists.landingAssist)
    targetVertical = -Math.min(
      t.landingDescent,
      Math.max(0.55, s.groundClearance * 0.5),
    );
  if (pos.y > t.maxAltitude)
    targetVertical = Math.min(
      targetVertical,
      -Math.min(5, (pos.y - t.maxAltitude) * 0.7),
    );
  const targetSpeed = landing
    ? controls.brake
      ? 0
      : t.landingSpeed
    : controls.brake
      ? 4
      : (controls.throttle ? t.maxSpeed : t.cruiseSpeed) +
        (t.boostSpeed - t.maxSpeed) * boost;
  const acceleration = clamp(
    (targetSpeed - forwardSpeed) * t.speedResponse,
    -t.braking,
    t.thrust * (1 + boost * 0.8),
  );
  const lateralX = v.x - fx * forwardSpeed,
    lateralZ = v.z - fz * forwardSpeed;
  const lift =
    9.81 *
    Math.min(1, (horizontalSpeed / t.liftSpeed) ** 2) *
    Math.max(0, up.y);
  const support = lift + (9.81 - lift) * clamp(up.y * 2, 0, 1);
  const vertical = clamp(
    (targetVertical - v.y) * t.verticalResponse,
    -t.maxVerticalAcceleration,
    t.maxVerticalAcceleration,
  );
  let ax = fx * acceleration - lateralX * t.lateralDrag - v.x * t.drag,
    az = fz * acceleration - lateralZ * t.lateralDrag - v.z * t.drag;
  // World bounds are a spring/damper zone. Recovery is reserved for severe escapes.
  if (Math.abs(pos.x) > t.softBoundary)
    ax -=
      Math.sign(pos.x) * (Math.abs(pos.x) - t.softBoundary) * 0.45 + v.x * 0.15;
  if (Math.abs(pos.z) > t.softBoundary)
    az -=
      Math.sign(pos.z) * (Math.abs(pos.z) - t.softBoundary) * 0.45 + v.z * 0.15;
  const blend =
    s.jetPower *
    (s.flightPhase === "landing"
      ? Math.max(0, 1 - s.groundConfirm / t.landingConfirm)
      : 1);
  rb.applyImpulse(
    {
      x: ax * mass * dt * blend,
      y: (support + vertical) * mass * dt * blend,
      z: az * mass * dt * blend,
    },
    true,
  );
  const pitch = Math.asin(clamp(forward.y, -1, 1)),
    bank = Math.atan2(-right.y, up.y);
  s.pitchAngle = pitch;
  s.bankAngle = bank;
  const pitchRate = av.x * right.x + av.y * right.y + av.z * right.z,
    rollRate = av.x * forward.x + av.y * forward.y + av.z * forward.z;
  const targetPitch = landing
    ? 0
    : clamp(
        controls.pitch * t.pitchLimit + climb * 0.08,
        -t.pitchLimit,
        t.pitchLimit,
      );
  const targetBank =
    landing && assists.landingAssist
      ? controls.steer * t.bankLimit * 0.4
      : clamp(
          controls.steer * t.bankLimit + controls.roll * 0.2,
          -t.bankLimit,
          t.bankLimit,
        );
  const level = assists.autoLevel || (landing && assists.landingAssist);
  const pitchTorque = level
    ? (targetPitch - pitch) * t.pitchGain - pitchRate * t.attitudeDamping
    : controls.pitch * 2 - pitchRate * 0.6;
  const rollTorque = level
    ? (targetBank - bank) * t.bankGain - rollRate * t.attitudeDamping
    : (controls.roll + controls.steer) * 2 - rollRate * 0.6;
  const yawTarget = -controls.steer * t.yawRate - controls.roll * 0.2;
  const yawTorque = (yawTarget - av.y) * t.yawResponse;
  rb.applyTorqueImpulse(
    {
      x:
        clamp(right.x * pitchTorque + forward.x * rollTorque, -14, 14) *
        mass *
        dt *
        blend,
      y:
        clamp(
          right.y * pitchTorque + forward.y * rollTorque + yawTorque,
          -14,
          14,
        ) *
        mass *
        dt *
        blend,
      z:
        clamp(right.z * pitchTorque + forward.z * rollTorque, -14, 14) *
        mass *
        dt *
        blend,
    },
    true,
  );
  const extra = Math.abs(climb) > 0 || boost > 0.2;
  s.flightFuel = clamp(
    s.flightFuel + (extra ? -t.assistEnergyDrain : t.energyRegen * 0.25) * dt,
    0,
    100,
  );
}
