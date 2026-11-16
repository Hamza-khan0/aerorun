import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.DEV_URL || "http://localhost:5173");
  await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
  const read = () =>
    page.evaluate(async () => ({
      ...(await import("/src/game/vehicle/state.ts")).vehiclePose,
    }));
  async function until(predicate, seconds = 35) {
    const end = Date.now() + seconds * 1000;
    let s;
    while (Date.now() < end) {
      s = await read();
      if (predicate(s)) return s;
      await page.waitForTimeout(60);
    }
    throw Error("timeout " + JSON.stringify(s));
  }
  await until((s) => s.contacts >= 2);
  const initial = await read();
  await page.keyboard.down("f");
  const flying = await until((s) => s.flightPhase === "flying");
  await page.keyboard.up("f");
  assert.equal(flying.transformCount, 1);
  assert.equal(flying.bodyHandle, initial.bodyHandle);
  assert.equal(flying.resetVersion, initial.resetVersion);
  assert(flying.wingDeployment === 1 && flying.y > 5);
  const first = await until((s) => s.checkpointIndex >= 1);
  assert(first.groundClearance > 4);
  await page.keyboard.down("Space");
  const slowed = await until((s) => Math.abs(s.speed) < 7);
  await page.keyboard.up("Space");
  assert(slowed.y > 4);
  await page.keyboard.down("u");
  const climbed = await until((s) => s.y > slowed.y + 2);
  await page.keyboard.up("u");
  assert(climbed.flightFuel < 100);
  await page.keyboard.down("n");
  await page.keyboard.down("w");
  const boosted = await until((s) => s.boost > 0.6 && s.nitro < 95);
  await page.keyboard.up("n");
  await page.keyboard.up("w");
  assert(boosted.boosting);
  await page.keyboard.down("d");
  const banked = await until(
    (s) => Math.abs(s.bankAngle) > 0.12 && Math.abs(s.yaw) > 0.2,
  );
  await page.keyboard.up("d");
  assert(banked.upY > 0.7);
  await page.getByRole("button", { name: "Pause game" }).click();
  const tick = (await read()).tick;
  await page.waitForTimeout(250);
  assert.equal((await read()).tick, tick);
  await page.getByRole("button", { name: "RESUME SESSION" }).click();
  const cdp = await page.context().newCDPSession(page),
    actions = ["ascend", "right", "boost"],
    points = [];
  for (let i = 0; i < actions.length; i++) {
    const b = await page
      .getByRole("button", { name: actions[i], exact: true })
      .boundingBox();
    points.push({ id: i + 1, x: b.x + b.width / 2, y: b.y + b.height / 2 });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: points,
  });
  await until((s) => s.verticalSpeed > 1 && s.boost > 0.3);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  const input = await page.evaluate(async () =>
    (await import("/src/game/input/controls.ts")).controls.read(),
  );
  assert(input.ascend === 0 && input.steer === 0 && !input.boost);
  await page.getByRole("button", { name: "action", exact: true }).click();
  const descending = await until((s) => s.flightPhase === "descending");
  assert.equal(descending.wingDeployment, 1);
  await page.keyboard.down("Space");
  const landed = await until(
    (s) => s.flightPhase === "driving" && s.completedFlights > 0,
    45,
  );
  await page.keyboard.up("Space");
  assert(
    landed.wingDeployment === 0 && landed.contacts >= 2 && landed.upY > 0.8,
  );
  assert.equal(landed.bodyHandle, initial.bodyHandle);
  assert.equal(landed.resetVersion, initial.resetVersion);
  await page.keyboard.down("w");
  await until((s) => s.speed > 2);
  await page.keyboard.up("w");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    for (const selector of [
      ".transform-control",
      ".arcade-actions",
      ".touches",
    ])
      assert(
        await page.locator(selector).evaluate((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            r.top >= 0 &&
            r.bottom <= innerHeight
          );
        }),
      );
    await page.screenshot({ path: `test-results/phase4-${width}.png` });
  }
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      initial: { body: initial.bodyHandle },
      flying: { y: flying.y, speed: flying.speed },
      firstRing: first.checkpointIndex,
      climbed: climbed.y,
      boosted: boosted.nitro,
      bank: banked.bankAngle,
      landed: {
        phase: landed.flightPhase,
        complete: landed.completedFlights,
        type: landed.landingType,
        up: landed.upY,
      },
      errors,
    }),
  );
} finally {
  await browser.close();
}
