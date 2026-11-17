import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } }),
    errors = [],
    downloads = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().includes(".glb") && r.resourceType() === "fetch")
      downloads.push(r.url());
  });
  await page.goto(process.env.DEV_URL || "http://localhost:5173");
  await page.getByRole("button", { name: "PLAY NOW" }).waitFor();
  const read = () =>
    page.evaluate(async () => ({
      ...(await import("/src/game/art/renderStats.ts")).renderStats,
    }));
  async function until(fn) {
    const end = Date.now() + 40000;
    let s;
    while (Date.now() < end) {
      s = await read();
      if (fn(s)) return s;
      await page.waitForTimeout(100);
    }
    throw Error("art timeout " + JSON.stringify(s));
  }
  const low = await until((s) => s.vehicleReady && s.lod === "mid");
  assert(low.draws < 160 && low.triangles < 80000);
  await page.screenshot({ path: "test-results/phase5-menu.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page
      .locator(".hero h1")
      .evaluate((el) => el.getBoundingClientRect().right <= innerWidth),
  );
  await page.screenshot({ path: "test-results/phase5-menu-mobile.png" });
  await page.setViewportSize({ width: 960, height: 540 });
  await page.getByRole("button", { name: "PLAY NOW" }).click();
  await page.getByRole("button", { name: "SETTINGS" }).click();
  await page.getByLabel("Adaptive graphics").uncheck();
  await page.getByLabel("Graphics quality").selectOption("medium");
  await page.getByLabel("Vehicle paint").selectOption("lagoon");
  await page.getByRole("button", { name: "DONE" }).click();
  await page.getByRole("button", { name: "RESUME SESSION" }).click();
  const medium = await until((s) => s.lod === "hero" && s.paint === "lagoon");
  await page.screenshot({ path: "test-results/phase5-medium.png" });
  for (const quality of ["high", "low", "high"]) {
    await page.getByRole("button", { name: "SETTINGS" }).click();
    await page.getByLabel("Graphics quality").selectOption(quality);
    await page.getByRole("button", { name: "DONE" }).click();
    await page.getByRole("button", { name: "RESUME SESSION" }).click();
    await until((s) => s.lod === (quality === "low" ? "mid" : "detail"));
  }
  const high = await read();
  assert(high.draws < 300 && high.geometries < 200 && high.textures < 16);
  assert(
    downloads.filter((u) => u.includes("kestrel-hero")).length === 1,
    "hero GLB cached across quality changes",
  );
  await page.keyboard.press("f");
  await page.waitForFunction(
    () =>
      document.querySelector(".flight-hud")?.dataset.flightPhase === "flying",
    null,
    { timeout: 45000 },
  );
  await until((s) => s.deployment > 0.99);
  await page.screenshot({ path: "test-results/phase5-flight.png" });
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
    await page.screenshot({ path: `test-results/phase5-${width}.png` });
  }
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({ low, medium, high, downloads, errors }, null, 2),
  );
  const fallback = await b.newPage({ viewport: { width: 844, height: 390 } });
  await fallback.route("**/*kestrel*.glb*", (route) =>
    route.request().resourceType() === "fetch"
      ? route.abort()
      : route.continue(),
  );
  await fallback.goto(process.env.DEV_URL || "http://localhost:5173");
  await fallback.getByRole("button", { name: "PLAY NOW" }).click();
  await fallback.getByRole("button", { name: "Pause game" }).waitFor();
  await fallback.keyboard.press("f");
  await fallback.waitForFunction(
    () =>
      document.querySelector(".flight-hud")?.dataset.flightPhase === "flying",
    null,
    { timeout: 45000 },
  );
  assert(!(await fallback.getByRole("button", { name: "RETRY" }).count()));
  console.log("Missing vehicle GLB fallback preserved flight gameplay");
  await fallback.screenshot({ path: "test-results/phase5-fallback.png" });
} finally {
  await b.close();
}
