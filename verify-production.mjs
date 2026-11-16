import { chromium } from "@playwright/test";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("https://aerorun-lilac.vercel.app");
await page.getByRole("button", { name: "ENTER TEST WORLD" }).waitFor();
await page.getByRole("button", { name: "ENTER TEST WORLD" }).click();
await page.getByRole("button", { name: "Pause game" }).waitFor();
await page.waitForTimeout(1000);
await page.screenshot({ path: "test-results/production.png" });
console.log(
  JSON.stringify({
    title: await page.title(),
    canvas: await page.locator("canvas").count(),
    errors,
    text: await page.locator("footer").innerText(),
  }),
);
await browser.close();
