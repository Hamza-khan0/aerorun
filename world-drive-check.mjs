import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: 844, height: 390 } });
  await page.goto(process.env.DEV_URL || "http://localhost:5217");
  await page.getByRole("button", { name: "PLAY NOW" }).click();
  await page.keyboard.down("w");
  await page.keyboard.down("n");
  await page.waitForTimeout(20000);
  await page.keyboard.up("n");
  await page.keyboard.up("w");
  const p = await page.evaluate(async () => ({
    ...(await import("/src/game/vehicle/state.ts")).vehiclePose,
  }));
  assert(
    p.z < -150 && p.resetVersion === 0,
    "continuous ground travel beyond old arena without reset",
  );
  assert(p.upY > 0.8 && p.y > -1);
  await page.screenshot({ path: "test-results/phase6-highway.png" });
  console.log({
    x: p.x,
    y: p.y,
    z: p.z,
    contacts: p.contacts,
    up: p.upY,
    tick: p.tick,
  });
} finally {
  await b.close();
}
