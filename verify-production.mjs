import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.BASE_URL || "https://aerorun-lilac.vercel.app");
  await page.getByText("HYBRID / 04", { exact: true }).waitFor();
  await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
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
  await page.screenshot({ path: "test-results/production-phase4-flight.png" });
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
  await page.screenshot({ path: "test-results/production-phase4-landed.png" });
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      url: page.url(),
      altitude,
      nitro,
      landed: true,
      continuedDriving: true,
      errors,
    }),
  );
} finally {
  await browser.close();
}
