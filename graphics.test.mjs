import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
test("photographed material downloads stay within 350 KiB total", () => {
  const names = ["asphalt_02", "grass_ground", "rock_face", "fir-tree"];
  const bytes = names.reduce(
    (sum, n) => sum + statSync(`src/assets/materials/${n}.webp`).size,
    0,
  );
  assert(bytes < 350 * 1024);
  console.log("Local CC0 material transfer bytes:", bytes);
});
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const moduleUrl = (file) =>
  "data:text/javascript;base64," +
  Buffer.from(stripTypeScriptTypes(readFileSync(file, "utf8"))).toString(
    "base64",
  );
const { vehicleDetail } = await import(
  moduleUrl("src/game/art/detailBudget.ts")
);
const terrainSource = stripTypeScriptTypes(
  readFileSync("src/game/art/terrainDetail.ts", "utf8"),
).replace(
  '"../openworld/data"',
  JSON.stringify(moduleUrl("src/game/openworld/data.ts")),
);
const { buildTerrainDetail } = await import(
  "data:text/javascript;base64," + Buffer.from(terrainSource).toString("base64")
);
test("higher detail is bounded and drops with device pressure or distance", () => {
  assert.equal(vehicleDetail("high", 1, false), "detail");
  assert.equal(vehicleDetail("high", 0.9, false), "hero");
  assert.equal(vehicleDetail("high", 0.7, false), "mid");
  assert.equal(vehicleDetail("low", 1, false), "mid");
  assert.equal(vehicleDetail("high", 1, true), "far");
  const low = buildTerrainDetail(0, 0, 0),
    high = buildTerrainDetail(0, 0, 2);
  assert(high.indices.length > low.indices.length);
  assert(high.indices.length / 3 < 60000);
  assert(low.indices.length / 3 < 35000);
  for (const n of high.positions) assert(Number.isFinite(n));
  console.log(
    "terrain triangles low/high",
    low.indices.length / 3,
    high.indices.length / 3,
  );
});
