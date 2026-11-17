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
  const errors = [],
    downloads = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().includes("/vision/"))
      downloads.push({ url: r.url(), status: r.status() });
  });
  p.on("requestfailed", (r) => {
    if (r.url().includes("/vision/"))
      console.log("vision request failed", r.url(), r.failure());
  });
  await p.goto(process.env.BASE_URL || "http://localhost:5218");
  await p.getByRole("button", { name: "CAMERA CONTROLS", exact: true }).click();
  if (process.env.VISION_MODE === "pose")
    await p.getByLabel("Tracking mode").selectOption("pose");
  await p.getByRole("button", { name: "ENABLE CAMERA", exact: true }).click();
  await p
    .getByRole("button", { name: "CALIBRATE NEUTRAL", exact: true })
    .waitFor({ state: "visible" });
  await p.waitForFunction(
    () => {
      const ready = [...document.querySelectorAll("button")].some(
        (b) => b.textContent === "CALIBRATE NEUTRAL" && !b.disabled,
      );
      const status =
        document.querySelector(".camera-controls strong")?.textContent || "";
      return ready || /failed|unavailable|timed out|Error/i.test(status);
    },
    null,
    { timeout: 60000 },
  );
  console.log(
    "vision startup",
    await p.locator(".camera-controls strong").innerText(),
    downloads,
  );
  assert(
    await p
      .getByRole("button", { name: "CALIBRATE NEUTRAL", exact: true })
      .isEnabled(),
  );
  const model = process.env.VISION_MODE === "pose" ? "pose.task" : "hand.task";
  assert(downloads.some((d) => d.url.endsWith(model) && d.status === 200));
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
