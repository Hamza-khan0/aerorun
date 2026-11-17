import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } }),
    errors = [],
    assets = [],
    sectors = [],
    surfaces = [];
  page.on("response", (response) => {
    if (response.url().includes(".webp"))
      surfaces.push({ url: response.url(), status: response.status() });
    if (/\/assets\/.*\.json(?:\?|$)/.test(response.url()))
      sectors.push({
        url: response.url(),
        status: response.status(),
        cache: response.headers()["cache-control"],
      });
    if (/\.glb(?:\?|$)/.test(response.url()))
      assets.push({
        url: response.url(),
        status: response.status(),
        cache: response.headers()["cache-control"],
      });
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.BASE_URL || "https://aerorun-lilac.vercel.app");
  await page
    .locator(".topbar")
    .getByText("SUNSKIP VALLEY", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "PLAY NOW" }).click();
  await page.getByRole("button", { name: "SETTINGS" }).click();
  await page.getByLabel("Adaptive graphics").uncheck();
  await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes("kestrel-detail") && r.status() === 200,
    ),
    page.getByLabel("Graphics quality").selectOption("high"),
  ]);
  await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes("kestrel-hero") && r.status() === 200,
    ),
    page.getByLabel("Graphics quality").selectOption("medium"),
  ]);
  await page.getByLabel("Adaptive graphics").check();
  await page.getByLabel("Vehicle paint").selectOption("lagoon");
  await page.getByRole("button", { name: "DONE" }).click();
  await page.getByRole("button", { name: "RESUME SESSION" }).click();
  const phase = (state) =>
    page.waitForFunction(
      (state) =>
        document.querySelector(".flight-hud")?.dataset.flightPhase === state,
      state,
      { timeout: 45000 },
    );
  await page.getByRole("button", { name: "action", exact: true }).click();
  await phase("flying");
  const altitude = parseFloat(
    await page.locator(".flight-readouts b").first().innerText(),
  );
  assert(altitude > 5);
  await page.waitForFunction(
    () =>
      /RING\s+[2-4]\/4/.test(document.querySelector(".flight-hud").innerText),
    null,
    { timeout: 30000 },
  );
  await page.keyboard.down("u");
  await page.waitForTimeout(700);
  await page.keyboard.up("u");
  await page.keyboard.down("w");
  await page.keyboard.down("n");
  await page.waitForTimeout(1400);
  await page.keyboard.up("n");
  await page.keyboard.up("w");
  const nitro = Number(
    await page
      .getByRole("meter", { name: "Nitro energy" })
      .getAttribute("value"),
  );
  assert(nitro < 100);
  await page.screenshot({ path: "test-results/production-phase5-flight.png" });
  await page.keyboard.down("Space");
  await page.getByRole("button", { name: "action", exact: true }).click();
  await phase("descending");
  await phase("driving");
  assert(
    (await page.locator(".flight-hud").innerText()).includes(
      "transformation complete",
    ),
  );
  await page.keyboard.up("Space");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => Number(document.querySelector(".driving-hud strong").textContent) > 3,
    null,
    { timeout: 5000 },
  );
  await page.keyboard.up("w");
  await page.screenshot({ path: "test-results/production-phase5-landed.png" });
  assert.deepEqual(errors, []);
  assert(
    surfaces.length === 4 && surfaces.every((s) => s.status === 200),
    "local photographic materials load",
  );
  assert(
    sectors.length > 0 &&
      sectors.every((s) => s.status === 200 && s.cache?.includes("immutable")),
  );
  await page.getByRole("button", { name: /MAP ·/ }).click();
  await page.getByLabel("World map with roads and player").waitFor();
  assert(
    assets.some(
      (asset) => asset.url.includes("kestrel-mid") && asset.status === 200,
    ),
  );
  assert(
    assets.some(
      (asset) => asset.url.includes("kestrel-detail") && asset.status === 200,
    ),
  );
  assert(
    assets.some(
      (asset) => asset.url.includes("valley-props") && asset.status === 200,
    ),
  );
  assert(
    assets.every(
      (asset) => asset.status === 200 && asset.cache?.includes("immutable"),
    ),
  );
  console.log(
    JSON.stringify({
      url: page.url(),
      altitude,
      nitro,
      landed: true,
      continuedDriving: true,
      errors,
      assets,
      sectorDownloads: sectors.length,
      materialDownloads: surfaces.length,
    }),
  );
} finally {
  await browser.close();
}
