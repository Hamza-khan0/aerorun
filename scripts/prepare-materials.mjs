import { chromium } from "@playwright/test";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const root = "test-results/material-sources/";
await mkdir(root, { recursive: true });
async function source(file, asset, key) {
  try {
    await readFile(root + file);
  } catch {
    const response = await fetch("https://api.polyhaven.com/files/" + asset);
    if (!response.ok) throw Error("Asset manifest unavailable: " + asset);
    const data = await response.json(),
      formats = (data[key] || data.Diffuse || data.diff)["1k"],
      entry = formats.jpg || formats.png;
    const image = await fetch(entry.url);
    if (!image.ok) throw Error("Source download failed");
    await writeFile(root + file, Buffer.from(await image.arrayBuffer()));
  }
}
await source("asphalt_02.jpg", "asphalt_02", "Diffuse");
await source("grass_ground.jpg", "grass_ground", "diff");
await source("rock_face.jpg", "rock_face", "diff");
await source("fir.jpg", "fir_tree_01", "twig_diff");
await source("fir-alpha.png", "fir_tree_01", "twig_alpha");
const b = await chromium.launch();
try {
  const page = await b.newPage();
  await mkdir("src/assets/materials", { recursive: true });
  for (const name of ["asphalt_02", "grass_ground", "rock_face"]) {
    const data = (await readFile(root + name + ".jpg")).toString("base64");
    const result = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = "data:image/jpeg;base64," + data;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      c.getContext("2d").drawImage(img, 0, 0, 512, 512);
      return c.toDataURL("image/webp", 0.78).split(",")[1];
    }, data);
    await writeFile(
      "src/assets/materials/" + name + ".webp",
      Buffer.from(result, "base64"),
    );
  }
  const result = await page.evaluate(
    async ({ color, alpha }) => {
      const load = async (data, type) => {
        const i = new Image();
        i.src = `data:image/${type};base64,${data}`;
        await i.decode();
        return i;
      };
      const img = await load(color, "jpeg"),
        mask = await load(alpha, "png"),
        branch = document.createElement("canvas"),
        m = document.createElement("canvas");
      branch.width = m.width = 280;
      branch.height = m.height = 320;
      const ctx = branch.getContext("2d"),
        mc = m.getContext("2d");
      ctx.drawImage(img, 170, 0, 280, 320, 0, 0, 280, 320);
      mc.drawImage(mask, 170, 0, 280, 320, 0, 0, 280, 320);
      const pixels = ctx.getImageData(0, 0, 280, 320),
        a = mc.getImageData(0, 0, 280, 320);
      for (let j = 0; j < pixels.data.length; j += 4)
        pixels.data[j + 3] = a.data[j];
      ctx.putImageData(pixels, 0, 0);
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 1024;
      const g = c.getContext("2d");
      const bark = g.createLinearGradient(245, 0, 268, 0);
      bark.addColorStop(0, "#393a2b");
      bark.addColorStop(0.5, "#7c7352");
      bark.addColorStop(1, "#454b38");
      g.fillStyle = bark;
      g.beginPath();
      g.moveTo(247, 1010);
      g.lineTo(253, 40);
      g.lineTo(260, 40);
      g.lineTo(267, 1010);
      g.fill();
      for (let layer = 0; layer < 14; layer++) {
        const y = 880 - layer * 57,
          width = 225 * (1 - layer / 16);
        for (let j = 0; j < 7; j++) {
          const side = j % 2 ? 1 : -1;
          g.save();
          g.translate(256 + (j - 3) * 3, y + (j % 3) * 8);
          g.rotate(side * (0.65 + (j % 4) * 0.23));
          g.globalAlpha = 1;
          g.drawImage(
            branch,
            -width * 0.45,
            -width * 1.5,
            width * 0.9,
            width * 1.5,
          );
          g.restore();
        }
      }
      g.drawImage(branch, 224, 8, 64, 100);
      return c.toDataURL("image/webp", 0.86).split(",")[1];
    },
    {
      color: (await readFile(root + "fir.jpg")).toString("base64"),
      alpha: (await readFile(root + "fir-alpha.png")).toString("base64"),
    },
  );
  await writeFile(
    "src/assets/materials/fir-tree.webp",
    Buffer.from(result, "base64"),
  );
} finally {
  await b.close();
}
