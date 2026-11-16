import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page.getByRole("button", { name: "ENTER TEST WORLD" }).waitFor();
await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
await page.keyboard.down("w");
await page.waitForTimeout(1200);
await page.keyboard.up("w");
const pose = await page.evaluate(async () => ({
  ...(await import("/src/game/vehicle/state.ts")).vehiclePose,
}));
assert(pose.z < 7, "keyboard moves body");
assert(pose.y > 0, "ground collider supports body");
await page.getByRole("button", { name: "Pause game" }).click();
await page.waitForTimeout(100);
const z = await page.evaluate(
  async () => (await import("/src/game/vehicle/state.ts")).vehiclePose.z,
);
await page.waitForTimeout(300);
const paused = await page.evaluate(
  async () => (await import("/src/game/vehicle/state.ts")).vehiclePose.z,
);
assert.equal(paused, z, "pause freezes body");
await page.getByRole("button", { name: "RESUME SESSION" }).click();
await page
  .getByRole("button", { name: "accelerate", exact: true })
  .dispatchEvent("pointerdown", { pointerId: 1 });
await page
  .getByRole("button", { name: "accelerate", exact: true })
  .dispatchEvent("pointercancel", { pointerId: 1 });
await page.evaluate(() => window.dispatchEvent(new Event("blur")));
await page.getByRole("button", { name: "RESUME SESSION" }).waitFor();
await page.getByRole("button", { name: "SETTINGS" }).click();
await page.getByLabel("Graphics quality").selectOption("balanced");
await page.getByRole("button", { name: "DONE" }).click();
for (const [w, h] of [
  [390, 844],
  [844, 390],
]) {
  await page.setViewportSize({ width: w, height: h });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: `test-results/mobile-${w}.png` });
}
assert.deepEqual(errors, []);
console.log(
  JSON.stringify(
    {
      pose,
      errors,
      checks:
        "keyboard, gravity, pause, pointer cancellation, blur, quality, portrait/landscape",
    },
    null,
    2,
  ),
);
await browser.close();
