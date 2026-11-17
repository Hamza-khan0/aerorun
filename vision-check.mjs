import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const context = await b.newContext({
    permissions: ["camera"],
    viewport: { width: 640, height: 360 },
  });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.BASE_URL || "http://localhost:5218");
  await p.getByRole("button", { name: "CAMERA CONTROLS", exact: true }).click();
  if (process.env.VISION_MODE === "pose")
    await p.getByLabel("Tracking mode").selectOption("pose");
  await p.getByRole("button", { name: "ENABLE CAMERA", exact: true }).click();
  await p
    .getByRole("button", { name: "CALIBRATE NEUTRAL", exact: true })
    .waitFor({ state: "visible" });
  await p.waitForTimeout(15000);
  console.log(await p.getByLabel("Camera Controls setup").innerText());
  await p.waitForFunction(
    () =>
      !document.querySelector("button:disabled") ||
      [...document.querySelectorAll("button")].some(
        (b) => b.textContent === "CALIBRATE NEUTRAL" && !b.disabled,
      ),
    null,
    { timeout: 30000 },
  );
  await p.waitForFunction(
    () =>
      /inference [1-9][0-9]* ms/.test(
        document.querySelector(".camera-controls output")?.textContent || "",
      ),
    null,
    { timeout: 60000 },
  );
  console.log(await p.getByLabel("Camera Controls setup").innerText());
  assert(
    !(await p
      .getByLabel("Camera Controls setup")
      .innerText()
      .then((t) => t.includes("Vision failed"))),
  );
  await p
    .getByRole("button", { name: "STOP CAMERA · TOUCH", exact: true })
    .click();
  assert.deepEqual(errors, []);
  console.log("worker initialized and camera stopped", errors);
} finally {
  await b.close();
}
