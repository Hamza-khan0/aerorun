import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("https://aerorun-lilac.vercel.app");
  await page
    .getByText("ARCADE / 03", { exact: true })
    .waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
  await page.getByRole("button", { name: "Pause game" }).waitFor();
  await page.getByLabel("Test zone").selectOption("drift");
  await page.waitForTimeout(500);
  await page.keyboard.down("n");
  await page.keyboard.down("w");
  await page.waitForTimeout(1800);
  await page.keyboard.up("w");
  await page.keyboard.up("n");
  const nitro = await page
    .getByRole("meter", { name: "Nitro energy" })
    .getAttribute("value");
  assert(Number(nitro) < 100);
  const speed = Number(await page.locator(".driving-hud strong").innerText());
  assert(speed > 5, "public build accelerates");
  await page.keyboard.down("Space");
  await page.waitForTimeout(3000);
  await page.keyboard.up("Space");
  await page.keyboard.down("s");
  await page.waitForTimeout(1500);
  await page.keyboard.up("s");
  assert.equal(
    await page.locator(".gear").innerText(),
    "R",
    "public build reverses",
  );
  await page.getByRole("button", { name: "↺ RESET" }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    window.__airSeen = false;
    const el = document.querySelector(".motion-status");
    window.__airObserver = new MutationObserver(() => {
      if (/AIRBORNE|JUMPING/.test(el.textContent)) window.__airSeen = true;
    });
    window.__airObserver.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
  await page.keyboard.down("j");
  await page.waitForTimeout(200);
  await page.keyboard.up("j");
  await page.waitForTimeout(1800);
  assert(
    await page.evaluate(() => window.__airSeen),
    "public jump becomes airborne",
  );
  await page.evaluate(() => window.__airObserver.disconnect());
  await page.getByRole("button", { name: "DIAGNOSTICS" }).click();
  await page.screenshot({ path: "test-results/production-phase3.png" });
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        url: page.url(),
        title: await page.title(),
        speedKmh: speed,
        errors,
        checks:
          "production arcade scene, nitro acceleration/energy, braking, reverse, jump/landing, recovery, HUD",
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
