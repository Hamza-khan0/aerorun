import { createArcadeState } from "./arcade";
import { createFlightState } from "../flight/stateMachine";
export const vehiclePose = {
  ...createFlightState(),
  ...createArcadeState(),
  x: 0,
  y: 1.1,
  z: 8,
  yaw: 0,
  speed: 0,
  verticalSpeed: 0,
  steer: 0,
  throttle: 0,
  brake: 0,
  contacts: 0,
  resetVersion: 0,
  tick: 0,
  upY: 1,
  wheelTravel: [0.48, 0.48, 0.48, 0.48],
  wheelSpin: [0, 0, 0, 0],
};
let resetRequested = false;
let zone: "circuit" | "drift" | "ramps" = "circuit";
export const recovery = {
  spawn() {
    return zone === "drift"
      ? { x: 28, y: 1.1, z: 22 }
      : zone === "ramps"
        ? { x: 30, y: 1.1, z: 10 }
        : { x: 0, y: 1.1, z: 8 };
  },
  request(next?: "circuit" | "drift" | "ramps") {
    if (next) zone = next;
    resetRequested = true;
  },
  consume() {
    const value = resetRequested;
    resetRequested = false;
    return value;
  },
};
