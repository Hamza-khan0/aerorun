import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.DEV_URL || "http://localhost:5173");
  await p.getByRole("button", { name: "PLAY NOW" }).click();
  await p.waitForTimeout(3500);
  await p.screenshot({ path: "test-results/realism-low.png" });
  console.log(
    await p.evaluate(async () => ({
      ...(await import("/src/game/art/renderStats.ts")).renderStats,
    })),
  );
  await p.getByRole("button", { name: "SETTINGS" }).click();
  await p.getByLabel("Graphics quality").selectOption("high");
  await p.getByLabel("Adaptive graphics").uncheck();
  await p.getByRole("button", { name: "DONE" }).click();
  await p.getByRole("button", { name: "RESUME SESSION" }).click();
  await p.waitForTimeout(2000);
  await p.screenshot({ path: "test-results/realism-high.png" });
  console.log(
    await p.evaluate(async () => ({
      ...(await import("/src/game/art/renderStats.ts")).renderStats,
    })),
  );
  assert.deepEqual(errors, []);
  console.log(errors);
} finally {
  await b.close();
}
