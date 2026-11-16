import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(process.env.DEV_URL || "http://localhost:5173");
await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
const read = () =>
  page.evaluate(async () => ({
    ...(await import("/src/game/vehicle/state.ts")).vehiclePose,
  }));
async function steps(n) {
  const start = (await read()).tick;
  const deadline = Date.now() + 45000;
  while ((await read()).tick < start + n) {
    if (Date.now() > deadline) throw new Error("simulation stalled");
    await page.waitForTimeout(50);
  }
}
async function reset() {
  await page.getByRole("button", { name: "↺ RESET" }).click();
  await steps(70);
}
await steps(90);
assert.equal((await read()).contacts, 4);
assert((await read()).y > 0.5);
await page.keyboard.down("w");
await steps(90);
const drive = await read();
await page.keyboard.up("w");
assert(drive.speed > 5);
assert(drive.z < 8);
assert(drive.upY > 0.9);
await page.keyboard.down("Space");
await steps(120);
const stopped = await read();
assert(Math.abs(stopped.speed) < 0.2);
await page.keyboard.up("Space");
await page.keyboard.down("s");
await steps(90);
const reverse = await read();
await page.keyboard.up("s");
assert(reverse.speed < -2);
await reset();
await page.keyboard.down("w");
await page.keyboard.down("d");
await steps(80);
const right = await read();
await page.keyboard.up("w");
await page.keyboard.up("d");
assert(right.x > 1, "right input turns toward positive X");
assert(right.upY > 0.8, "stable turn");
await reset();
await page.keyboard.down("s");
await page.keyboard.down("d");
await steps(80);
const reverseTurn = await read();
await page.keyboard.up("s");
await page.keyboard.up("d");
assert(
  reverseTurn.yaw * right.yaw < 0,
  "reverse steering changes yaw direction",
);
await reset();
await page.keyboard.down("w");
await steps(420);
await page.keyboard.up("w");
const wall = await read();
assert(wall.z > -60, "barrier blocks car");
assert(wall.upY > 0.5, "impact remains recoverable");
await reset();
assert(Math.abs((await read()).z - 8) < 0.1);
await page.getByRole("button", { name: "Pause game" }).click();
const tick = (await read()).tick;
await page.waitForTimeout(300);
assert.equal((await read()).tick, tick);
await page.getByRole("button", { name: "RESUME SESSION" }).click();
// Real browser touch points can hold throttle and steering simultaneously.
const cdp = await page.context().newCDPSession(page);
const a = await page
    .getByRole("button", { name: "accelerate", exact: true })
    .boundingBox(),
  r = await page
    .getByRole("button", { name: "right", exact: true })
    .boundingBox();
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchStart",
  touchPoints: [
    { id: 1, x: a.x + a.width / 2, y: a.y + a.height / 2 },
    { id: 2, x: r.x + r.width / 2, y: r.y + r.height / 2 },
  ],
});
await steps(30);
const touch = await read();
assert(touch.throttle > 0.5 && touch.steer < -0.05);
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchCancel",
  touchPoints: [],
});
const input = await page.evaluate(async () =>
  (await import("/src/game/input/controls.ts")).controls.read(),
);
assert.equal(input.throttle, 0);
assert.equal(input.steer, 0);
await page.getByRole("button", { name: "DIAGNOSTICS" }).click();
await page.screenshot({ path: "test-results/phase2-desktop.png" });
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
  await page.screenshot({ path: `test-results/phase2-${width}.png` });
}
assert.deepEqual(errors, []);
console.log(
  JSON.stringify(
    { drive, stopped, reverse, right, reverseTurn, wall, touch, errors },
    null,
    2,
  ),
);
await browser.close();
