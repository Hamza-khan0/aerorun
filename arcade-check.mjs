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
  async function steps(n) {
    const target = (await read()).tick + n,
      deadline = Date.now() + 45000;
    while ((await read()).tick < target) {
      if (Date.now() > deadline) throw Error("simulation stalled");
      await page.waitForTimeout(35);
    }
  }
  async function reset(zone = "drift") {
    await page.getByLabel("Test zone").selectOption(zone);
    await page.getByRole("button", { name: "↺ RESET" }).click();
    await steps(60);
  }
  await reset();
  assert((await read()).contacts >= 2);
  await page.keyboard.down("w");
  await steps(65);
  const normal = await read();
  await page.keyboard.up("w");
  assert(normal.speed > 3);
  await reset();
  await page.keyboard.down("w");
  await page.keyboard.down("n");
  await steps(65);
  const boosted = await read();
  await page.keyboard.up("n");
  await page.keyboard.up("w");
  assert(boosted.speed > normal.speed + 1);
  assert(boosted.nitro < 99 && boosted.nitro >= 0);
  await reset();
  const beforeJump = await read();
  await page.keyboard.down("i");
  await page.keyboard.down("j");
  await steps(40);
  const jump = await read();
  assert.equal(jump.jumpCount, 1);
  assert(jump.maxHeight > 2 && jump.airborneTicks > 0);
  await page.keyboard.up("i");
  await steps(120);
  const landed = await read();
  await page.keyboard.up("j");
  assert.equal(landed.jumpCount, 1);
  assert(
    landed.landingCount > beforeJump.landingCount &&
      landed.contacts >= 2 &&
      landed.upY > 0.85,
  );
  const air = jump,
    corrected = landed;
  await reset();
  await page.keyboard.down("w");
  await steps(65);
  await page.keyboard.down("d");
  await page.keyboard.down("Shift");
  await steps(60);
  const drift = await read();
  await page.keyboard.up("d");
  await page.keyboard.up("Shift");

  assert(drift.drift > 0.25);
  assert(
    drift.driftScore > 0 || drift.bankedDrift > 0,
    "real slide earns score",
  );
  await steps(100);
  const recovered = await read();
  await page.keyboard.up("w");
  assert(recovered.drift < 0.1);
  assert(recovered.upY > 0.7);
  await reset("ramps");
  const landBefore = (await read()).landingCount;
  await page.keyboard.down("w");
  let peak = 0,
    airSeen = false;
  for (let i = 0; i < 20; i++) {
    await steps(12);
    const s = await read();
    peak = Math.max(peak, s.y);
    airSeen ||= s.contacts === 0;
  }
  await page.keyboard.up("w");
  const ramp = await read();
  assert(peak > 2.5, "elevated lane reached");
  assert(airSeen, "ramp launches vehicle");
  assert(ramp.landingCount > landBefore, "ramp run lands");
  await reset();
  const audio = () =>
    page.evaluate(async () =>
      (await import("/src/game/audio/engine.ts")).drivingAudio.status(),
    );
  assert.equal(await audio(), "running");
  await page.getByRole("button", { name: "Pause game" }).click();
  await page.waitForTimeout(200);
  assert.equal(await audio(), "suspended");
  await page.getByRole("button", { name: "RESUME SESSION" }).click();
  await page.waitForTimeout(200);
  assert.equal(await audio(), "running");
  const cdp = await page.context().newCDPSession(page);
  const actions = ["accelerate", "boost", "right"];
  const points = [];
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
  await steps(20);
  const touch = await read();
  assert(touch.throttle > 0.5 && touch.boost > 0.2 && touch.steer < 0);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  const cleared = await page.evaluate(async () =>
    (await import("/src/game/input/controls.ts")).controls.read(),
  );
  assert(!cleared.boost && cleared.throttle === 0 && cleared.steer === 0);
  await page.getByRole("button", { name: "SETTINGS" }).click();
  await page.getByLabel("Camera shake").fill("0");
  await page.getByLabel("Swap control sides").check();
  await page.getByRole("button", { name: "DONE" }).click();
  await page.getByRole("button", { name: "RESUME SESSION" }).click();
  assert(
    await page
      .locator("main")
      .evaluate((e) => e.classList.contains("left-handed")),
  );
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
    const zones = [".arcade-actions", ".touches"];
    for (const selector of zones) {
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
    }
    await page.screenshot({ path: `test-results/phase3-${width}.png` });
  }
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        normal,
        boosted,
        jump,
        air,
        corrected,
        landed,
        drift,
        recovered,
        ramp: { peak, airSeen, landings: ramp.landingCount },
        touch,
        errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
