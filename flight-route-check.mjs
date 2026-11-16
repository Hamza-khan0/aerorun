import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: 844, height: 390 } });
  await page.goto(process.env.DEV_URL || "http://localhost:5173");
  await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
  await page.keyboard.press("f");
  await page.evaluate(async () => {
    const { controls } = await import("/src/game/input/controls.ts"),
      { vehiclePose: p } = await import("/src/game/vehicle/state.ts"),
      { aerialRings } = await import("/src/game/flight/checkpoints.ts");
    window.__pilot = { done: false, land: false, lastRing: 0 };
    const set = (a, v) => controls.set("test-pilot", a, v);
    function run() {
      const s = window.__pilot;
      if (s.done) return;
      const ringsDone = p.checkpointLaps > 0;
      if (p.flightPhase === "driving" && p.completedFlights > 0) {
        s.done = true;
        controls.clear();
        return;
      }
      const target = ringsDone
        ? { x: 28, y: 7, z: 26 }
        : aerialRings[p.checkpointIndex];
      const dx = target.x - p.x,
        dz = target.z - p.z,
        distance = Math.hypot(dx, dz),
        heading = Math.atan2(-dx, -dz);
      let error = Math.atan2(
        Math.sin(heading - p.yaw),
        Math.cos(heading - p.yaw),
      );
      set("right", error < -0.08);
      set("left", error > 0.08);
      set("ascend", !ringsDone && p.y < target.y - 0.7);
      set("descend", !ringsDone && p.y > target.y + 0.7);
      set("brake", Math.abs(error) > 0.6 || (ringsDone && distance < 14));
      if (ringsDone && distance < 9 && !s.land) {
        set("action", true);
        s.land = true;
      } else set("action", false);
      requestAnimationFrame(run);
    }
    requestAnimationFrame(run);
  });
  let status;
  for (let i = 0; i < 70; i++) {
    await page.waitForTimeout(1000);
    status = await page.evaluate(async () => {
      const p = (await import("/src/game/vehicle/state.ts")).vehiclePose;
      return {
        done: window.__pilot.done,
        phase: p.flightPhase,
        ring: p.checkpointIndex,
        laps: p.checkpointLaps,
        x: p.x,
        y: p.y,
        z: p.z,
        up: p.upY,
      };
    });
    if (i % 10 === 0) console.log(status);
    if (i === 5)
      await page.screenshot({ path: "test-results/flight-wings.png" });
    if (status.done) break;
  }
  await page.screenshot({ path: "test-results/flight-route.png" });
  console.log("final", status);
  assert(
    status.done &&
      status.laps > 0 &&
      Math.hypot(status.x - 28, status.z - 26) < 10,
  );
} finally {
  await b.close();
}
