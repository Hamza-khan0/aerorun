import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const d = await import(
  "data:text/javascript;base64," +
    Buffer.from(
      stripTypeScriptTypes(readFileSync("src/game/openworld/data.ts", "utf8")),
    ).toString("base64")
);
test("world sectors cover 1.6km, stay deterministic and keep routes clear", () => {
  assert.equal(d.chunkIds.length, 64);
  for (const c of d.chunkIds) {
    const a = d.generateChunk(c.cx, c.cz);
    assert.deepEqual(a, d.generateChunk(c.cx, c.cz));
    assert.deepEqual(
      JSON.parse(readFileSync(`src/assets/world/${c.id}.json`)).props,
      a,
    );
    for (const p of a) {
      assert(d.roadDistance(p.x, p.z) >= 15);
      assert.equal(p.y, d.heightAt(p.x, p.z));
    }
  }
});
test("streaming is bounded, predictive, flight-aware and follows all regions", () => {
  for (const r of d.regions) {
    const a = d.wantedChunks(r.x, r.z, 0, 0, 0, "low");
    assert(a.length > 0 && a.length <= 16);
    assert(
      a.some(
        (c) =>
          r.x >= c.cx * 200 &&
          r.x <= (c.cx + 1) * 200 &&
          r.z >= c.cz * 200 &&
          r.z <= (c.cz + 1) * 200,
      ),
    );
  }
  assert(
    d.wantedChunks(0, 0, 100, 42, 0, "high").length >
      d.wantedChunks(0, 0, 0, 0, 0, "low").length,
  );
  assert.notDeepEqual(
    d.wantedChunks(0, 0, 0, 42, 0, "low"),
    d.wantedChunks(0, 0, 0, 42, Math.PI, "low"),
  );
});
test("terrain is finite, hub-compatible, and drivable with classified surfaces", () => {
  assert.equal(d.heightAt(0, 0), 0);
  for (let x = -790; x < 800; x += 15)
    for (let z = -790; z < 800; z += 15) {
      const h = d.heightAt(x, z);
      assert(Number.isFinite(h) && h >= 0 && h < 90);
      assert(Math.abs(d.heightAt(x + 1, z) - h) < 0.55);
      assert(Math.abs(d.heightAt(x, z + 1) - h) < 0.55);
    }
  assert.equal(d.surfaceAt(400, -400), "asphalt");
  assert.equal(d.regionAt(550, 550).id, "mountain");
});
