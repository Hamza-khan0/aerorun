import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: 1100, height: 700 } }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.DEV_URL || "http://localhost:5216");
  await page.getByRole("button", { name: "PLAY NOW" }).click();
  await page.waitForTimeout(3000);
  await page.getByRole("button", { name: "Pause game" }).click();
  for (const [x, z] of [
    [400, -400],
    [550, 550],
    [-400, 400],
    [-400, -140],
    [0, 400],
    [0, 0],
    [400, -400],
    [0, 0],
  ]) {
    await page.evaluate(
      async ({ x, z }) => {
        const { vehiclePose: p } = await import("/src/game/vehicle/state.ts");
        const { heightAt } = await import("/src/game/openworld/data.ts");
        Object.assign(p, { x, z, y: heightAt(x, z) + 2 });
      },
      { x, z },
    );
    await page.waitForTimeout(5000);
    const status = await page.evaluate(async () => {
      const { worldState: s } = await import("/src/game/openworld/data.ts");
      return {
        active: s.active,
        pending: s.pending,
        region: s.region,
        discovered: s.discovered.size,
      };
    });
    assert(status.active > 0 && status.active < 30);
    console.log(x, z, status);
    if (x === 550)
      await page.screenshot({ path: "test-results/phase6-mountain.png" });
    if (x === 400)
      await page.screenshot({ path: "test-results/phase6-city.png" });
  }
  await page.keyboard.press("r");
  await page.getByRole("button", { name: "RESUME SESSION" }).click();
  await page.getByRole("button", { name: "↺ RESET" }).click();
  await page.waitForTimeout(500);
  await page.keyboard.press("f");
  await page.waitForFunction(
    () =>
      document.querySelector(".flight-hud").dataset.flightPhase === "flying",
    null,
    { timeout: 45000 },
  );
  await page.keyboard.down("w");
  await page.keyboard.down("u");
  await page.waitForTimeout(16000);
  await page.keyboard.up("w");
  await page.keyboard.up("u");
  const pose = await page.evaluate(async () => ({
    ...(await import("/src/game/vehicle/state.ts")).vehiclePose,
  }));
  assert(Math.hypot(pose.x, pose.z) > 150, "actual flight leaves old arena");
  assert(pose.y > 10);
  await page.screenshot({ path: "test-results/phase6-exploration.png" });
  assert.deepEqual(errors, []);
  console.log({ traversal: { x: pose.x, y: pose.y, z: pose.z }, errors });
  const fail = await b.newPage();
  await fail.route("**/src/assets/world/*.json*", (route) =>
    route.request().resourceType() === "fetch"
      ? route.abort()
      : route.continue(),
  );
  await fail.goto(process.env.DEV_URL || "http://localhost:5216");
  await fail.getByRole("button", { name: "PLAY NOW" }).click();
  await fail.waitForTimeout(5000);
  const s = await fail.evaluate(async () => {
    const { worldState: s } = await import("/src/game/openworld/data.ts");
    return { active: s.active, failed: s.failed };
  });
  assert(s.failed > 0 && s.active > 0);
  console.log("fallback", s);
} finally {
  await b.close();
}
