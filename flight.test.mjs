import test from "node:test";
import assert from "node:assert/strict";
import {
  createFlightState,
  advanceFlight,
  isPowered,
} from "./src/game/flight/stateMachine.ts";
import { aerialRings, crossesRing } from "./src/game/flight/checkpoints.ts";
import { createArcadeState, advanceArcade } from "./src/game/vehicle/arcade.ts";
const ground = {
  y: 0.73,
  speed: 0,
  vertical: 0,
  contacts: 4,
  up: 1,
  clearance: 0.73,
};
function steps(s, sample, count, transform = false) {
  for (let i = 0; i < count; i++) advanceFlight(s, sample, transform, 1 / 60);
}
test("hold transform deploys exactly once and leaves aerial wings deployed", () => {
  const s = createFlightState();
  steps(s, ground, 100, true);
  assert.equal(s.transformCount, 1);
  assert.equal(s.flightPhase, "takeoff");
  assert.equal(s.wingDeployment, 1);
  assert(isPowered(s));
  steps(s, { ...ground, y: 9, contacts: 0, clearance: 9 }, 60, true);
  assert.equal(s.flightPhase, "flying");
  assert.equal(s.transformCount, 1);
});
test("airborne toggle requests descent and cannot retract wings", () => {
  const s = createFlightState();
  s.flightPhase = "flying";
  s.wingDeployment = 1;
  advanceFlight(
    s,
    { ...ground, y: 15, contacts: 0, clearance: 15 },
    true,
    1 / 60,
  );
  assert.equal(s.flightPhase, "descending");
  steps(s, { ...ground, y: 10, contacts: 0, clearance: 10 }, 90);
  assert.equal(s.wingDeployment, 1);
  assert.equal(s.flightPhase, "descending");
});
test("safe contacts confirm landing then retract and return to driving", () => {
  const s = createFlightState();
  s.flightPhase = "descending";
  s.wingDeployment = 1;
  steps(s, ground, 150);
  assert.equal(s.flightPhase, "driving");
  assert.equal(s.completedFlights, 1);
  assert.equal(s.wingDeployment, 0);
});
test("rough or inverted contact cannot finish a landing; a bounce restores flight", () => {
  for (const bad of [
    { ...ground, vertical: -8 },
    { ...ground, up: 0.3 },
    { ...ground, contacts: 0 },
  ]) {
    const s = createFlightState();
    s.flightPhase = "descending";
    s.wingDeployment = 1;
    steps(s, bad, 150);
    assert.equal(s.flightPhase, "descending");
  }
  const s = createFlightState();
  s.flightPhase = "retracting";
  s.wingDeployment = 0.5;
  advanceFlight(
    s,
    { ...ground, y: 4, contacts: 0, clearance: 4 },
    false,
    1 / 60,
  );
  assert.equal(s.flightPhase, "takeoff");
  assert.equal(s.wingDeployment, 1);
});
test("deployment is rejected while overturned or reversing", () => {
  for (const bad of [
    { ...ground, up: -1 },
    { ...ground, speed: -5 },
  ]) {
    const s = createFlightState();
    advanceFlight(s, bad, true, 1 / 60);
    assert.equal(s.flightPhase, "driving");
    assert.equal(s.transformCount, 0);
  }
});
test("swept checkpoints require forward plane crossing inside the aperture", () => {
  const r = aerialRings[0];
  assert(
    crossesRing(
      { x: r.x, y: r.y, z: r.z + 20 },
      { x: r.x, y: r.y, z: r.z - 20 },
      r,
    ),
  );
  assert(
    !crossesRing(
      { x: 20, y: r.y, z: r.z + 2 },
      { x: 20, y: r.y, z: r.z - 2 },
      r,
    ),
  );
  assert(
    !crossesRing({ x: 0, y: r.y, z: r.z - 2 }, { x: 0, y: r.y, z: r.z + 2 }, r),
  );
  assert(!crossesRing({ x: 0, y: r.y, z: r.z }, { x: 0, y: r.y, z: r.z }, r));
});
test("flight nitro shares resource accounting without enabling double jump", () => {
  const s = createArcadeState(),
    input = {
      steer: 0,
      throttle: 1,
      brake: 0,
      reverse: 0,
      handbrake: 1,
      boost: true,
      jump: true,
      pitch: 0,
      roll: 0,
      transform: false,
      ascend: 0,
      descend: 0,
    };
  for (let i = 0; i < 60; i++)
    assert(!advanceArcade(s, input, 18, 0, 1 / 60, true));
  assert(s.boosting && s.nitro < 80);
  assert.equal(s.jumpCount, 0);
  assert.equal(s.drift, 0);
});
import { controls as inputQueue } from "./src/game/input/controls.ts";
test("short transform/jump taps survive until the next simulation step", () => {
  for (const action of ["action", "jump"]) {
    inputQueue.clear();
    inputQueue.set("test", action, true);
    inputQueue.set("test", action, false);
    const key = action === "action" ? "transform" : "jump";
    assert(inputQueue.sample()[key]);
    assert(!inputQueue.sample()[key]);
  }
  inputQueue.clear();
});
