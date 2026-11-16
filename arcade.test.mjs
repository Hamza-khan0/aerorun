import assert from "node:assert/strict";
import { test } from "node:test";
import { createArcadeState, advanceArcade } from "./src/game/vehicle/arcade.ts";
const idle = {
  steer: 0,
  throttle: 0,
  brake: 0,
  reverse: 0,
  handbrake: 0,
  boost: false,
  jump: false,
  pitch: 0,
  roll: 0,
  transform: false,
};
test("nitro exhausts, locks while held, regenerates and requires release", () => {
  const s = createArcadeState(),
    i = { ...idle, throttle: 1, boost: true };
  for (let k = 0; k < 300; k++) advanceArcade(s, i, 15, 4, 1 / 60);
  assert(s.boostLocked);
  assert(!s.boosting);
  assert(s.nitro >= 0 && s.nitro <= 100);
  for (let k = 0; k < 120; k++) advanceArcade(s, idle, 15, 4, 1 / 60);
  advanceArcade(s, i, 15, 4, 1 / 60);
  assert(s.boosting);
});
test("jump is edge-triggered and cannot retrigger in air or on held landing", () => {
  const s = createArcadeState(),
    i = { ...idle, jump: true };
  assert(advanceArcade(s, i, 5, 4, 1 / 60));
  for (let k = 0; k < 120; k++)
    assert(!advanceArcade(s, i, 5, k < 60 ? 0 : 4, 1 / 60));
  assert.equal(s.jumpCount, 1);
  advanceArcade(s, idle, 5, 4, 1 / 60);
  assert(advanceArcade(s, i, 5, 4, 1 / 60));
});
test("drift requires speed and steering, can overlap boost, recovers and banks score", () => {
  const s = createArcadeState(),
    i = { ...idle, steer: 1, handbrake: 1, throttle: 1, boost: true };
  for (let k = 0; k < 60; k++) advanceArcade(s, i, 2, 4, 1 / 60);
  assert.equal(s.drift, 0);
  s.slipAngle = 0.3;
  for (let k = 0; k < 90; k++) advanceArcade(s, i, 12, 4, 1 / 60);
  assert(s.drifting && s.boosting && s.driftScore > 0);
  for (let k = 0; k < 120; k++) advanceArcade(s, idle, 12, 4, 1 / 60);
  assert(s.drift < 0.02 && s.bankedDrift > 0);
});
test("resource transitions agree at 30 and 60 fixed steps", () => {
  const run = (hz) => {
    const s = createArcadeState();
    for (let k = 0; k < hz * 2; k++)
      advanceArcade(s, { ...idle, throttle: 1, boost: true }, 15, 4, 1 / hz);
    return s;
  };
  const a = run(30),
    b = run(60);
  assert(Math.abs(a.nitro - b.nitro) < 1e-8);
  assert(Math.abs(a.boost - b.boost) < 1e-8);
});
test("no ground propulsion boost while airborne or braking", () => {
  for (const [contacts, brake] of [
    [0, 0],
    [4, 1],
  ]) {
    const s = createArcadeState();
    advanceArcade(
      s,
      { ...idle, throttle: 1, boost: true, brake },
      12,
      contacts,
      1 / 60,
    );
    assert(!s.boosting);
  }
});
