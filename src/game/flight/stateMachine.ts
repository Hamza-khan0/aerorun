import { flightTuning as t } from "./tuning.ts";
export type FlightPhase =
  | "driving"
  | "deploying"
  | "takeoff"
  | "flying"
  | "descending"
  | "landing"
  | "retracting"
  | "crashed";
export function createFlightState() {
  return {
    flightPhase: "driving" as FlightPhase,
    wingDeployment: 0,
    jetPower: 0,
    flightFuel: 100,
    flightTargetAltitude: 0,
    flightElapsed: 0,
    groundConfirm: 0,
    transformHeld: false,
    transformCount: 0,
    completedFlights: 0,
    flightAllowed: true,
    flightMessage: "Ready for assisted takeoff",
    landingType: "none" as "none" | "safe" | "rough" | "crash",
    groundClearance: 0,
    altitude: 0,
    pitchAngle: 0,
    bankAngle: 0,
    flightTicks: 0,
    bodyHandle: 0,
    checkpointIndex: 0,
    checkpointLaps: 0,
  };
}
export type FlightState = ReturnType<typeof createFlightState>;
export interface FlightSample {
  y: number;
  speed: number;
  vertical: number;
  contacts: number;
  up: number;
  clearance: number;
}
export function isPowered(s: FlightState) {
  return (
    s.flightPhase === "takeoff" ||
    s.flightPhase === "flying" ||
    s.flightPhase === "descending" ||
    s.flightPhase === "landing"
  );
}
function transition(s: FlightState, phase: FlightPhase) {
  s.flightPhase = phase;
  s.flightElapsed = 0;
  s.groundConfirm = 0;
}
export function advanceFlight(
  s: FlightState,
  sample: FlightSample,
  transform: boolean,
  dt: number,
) {
  const edge = transform && !s.transformHeld;
  s.transformHeld = transform;
  s.flightElapsed += dt;
  s.flightAllowed =
    sample.up > 0.55 && sample.y < t.maxAltitude + 5 && sample.speed > -3;
  if (s.flightPhase === "driving" && !s.flightAllowed)
    s.flightMessage =
      "Transformation unavailable · level vehicle and stop reversing";
  if (edge) {
    if (s.flightPhase === "driving" && s.flightAllowed) {
      transition(s, "deploying");
      s.flightTargetAltitude = Math.min(
        t.maxAltitude - 4,
        sample.y + t.takeoffHeight,
      );
      s.transformCount++;
      s.landingType = "none";
      s.flightMessage = "Deploying wings";
    } else if (s.flightPhase === "flying" || s.flightPhase === "takeoff") {
      transition(s, "descending");
      s.flightMessage = "Landing requested · wings stay deployed";
    } else if (s.flightPhase === "descending") {
      transition(s, "flying");
      s.flightTargetAltitude = sample.y;
      s.flightMessage = "Flight resumed";
    } else if (s.flightPhase === "driving")
      s.flightMessage = "Level the vehicle and stop reversing to transform";
  }
  if (s.flightPhase === "deploying") {
    s.wingDeployment = Math.min(1, s.flightElapsed / t.deploymentTime);
    if (s.wingDeployment >= 1) {
      if (
        t.shortTakeoff ||
        sample.speed >= t.takeoffSpeed ||
        sample.contacts === 0
      ) {
        transition(s, "takeoff");
        s.flightMessage = "Jets online · assisted takeoff";
      } else s.flightMessage = "Accelerate for takeoff";
    }
  }
  if (
    s.flightPhase === "takeoff" &&
    ((sample.y >= s.flightTargetAltitude - 1.5 && sample.contacts === 0) ||
      s.flightElapsed > 5)
  ) {
    transition(s, "flying");
    s.flightMessage = "Free flight · F / LAND to descend";
  }
  if (
    s.flightPhase === "descending" &&
    sample.contacts >= 2 &&
    sample.clearance < 1.4 &&
    sample.up > t.safeUp &&
    Math.abs(sample.vertical) < t.safeVerticalSpeed
  ) {
    transition(s, "landing");
    s.flightMessage = "Touchdown · transferring to wheels";
  }
  if (s.flightPhase === "landing") {
    if (
      sample.contacts < 2 ||
      sample.up < t.safeUp ||
      Math.abs(sample.vertical) > t.safeVerticalSpeed
    ) {
      transition(s, "descending");
    } else {
      s.groundConfirm += dt;
      if (s.groundConfirm >= t.landingConfirm) {
        transition(s, "retracting");
        s.landingType = s.landingType === "rough" ? "rough" : "safe";
        s.flightMessage = "Safe landing · retracting wings";
      }
    }
  }
  if (s.flightPhase === "retracting") {
    // Never finish folding after a ramp/bounce removes wheel support.
    if (sample.contacts < 2 && sample.clearance > 1.8) {
      transition(s, "takeoff");
      s.wingDeployment = 1;
      s.flightTargetAltitude = sample.y + 3;
      s.flightMessage = "Landing interrupted · restoring flight";
    } else {
      s.wingDeployment = Math.max(0, 1 - s.flightElapsed / t.retractionTime);
      if (s.wingDeployment === 0) {
        transition(s, "driving");
        s.completedFlights++;
        s.flightMessage = "Driving · transformation complete";
      }
    }
  }
  const target = isPowered(s) && s.flightPhase !== "landing" ? 1 : 0;
  s.jetPower += (target - s.jetPower) * (1 - Math.exp(-3 * dt));
  if (isPowered(s)) s.flightTicks++;
  if (!isPowered(s))
    s.flightFuel = Math.min(100, s.flightFuel + t.energyRegen * dt);
  return isPowered(s);
}
