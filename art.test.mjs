import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import test from "node:test";
import {
  createAdaptiveState,
  observeQuality,
} from "./src/game/art/adaptive.ts";
const names = [
  "kestrel-detail",
  "kestrel-hero",
  "kestrel-mid",
  "kestrel-far",
  "nomad-concept",
  "vector-concept",
];
test("GLBs are self-contained and preserve animation bindings within measured budgets", async () => {
  const report = [];
  for (const name of names) {
    const file = await fs.readFile(
      new URL("./src/assets/vehicles/" + name + ".glb", import.meta.url),
    );
    assert.equal(file.readUInt32LE(0), 0x46546c67);
    assert.equal(file.readUInt32LE(4), 2);
    const length = file.readUInt32LE(12),
      gltf = JSON.parse(file.subarray(20, 20 + length).toString());
    const nodes = new Set(gltf.nodes.map((n) => n.name));
    for (const binding of [
      "Chassis",
      "Wheel_FL",
      "Wheel_FR",
      "Wheel_RL",
      "Wheel_RR",
      "Spin_FL",
      "Spin_FR",
      "Spin_RL",
      "Spin_RR",
      "Wing_L",
      "Wing_R",
      "Flap_L",
      "Flap_R",
      "Jet_L",
      "Jet_R",
    ])
      assert(nodes.has(binding), name + " lacks " + binding);
    assert(gltf.animations.some((a) => a.name === "DeployWings"));
    assert(gltf.animations.some((a) => a.name === "RetractWings"));
    assert(!gltf.buffers.some((b) => b.uri));
    assert(!gltf.images?.length);
    const triangles = gltf.meshes.reduce(
      (sum, m) =>
        sum +
        m.primitives.reduce(
          (n, p) =>
            n +
            (p.indices === undefined
              ? gltf.accessors[p.attributes.POSITION].count
              : gltf.accessors[p.indices].count) /
              3,
          0,
        ),
      0,
    );
    assert(triangles <= (name === "kestrel-detail" ? 50000 : 20000));
    assert(file.length < (name === "kestrel-detail" ? 1100000 : 400000));
    report.push({
      name,
      bytes: file.length,
      gzip: gzipSync(file).length,
      triangles,
    });
  }
  console.log(report);
});
test("adaptive quality respects dwell, cooldown, lower bound and slow recovery", () => {
  const s = createAdaptiveState();
  for (let i = 0; i < 5; i++) observeQuality(s, 45, 1, true);
  assert.equal(s.scale, 1);
  observeQuality(s, 45, 1, true);
  assert(Math.abs(s.scale - 0.9) < 1e-9);
  for (let i = 0; i < 8; i++) observeQuality(s, 45, 1, true);
  assert(Math.abs(s.scale - 0.9) < 1e-9);
  for (let i = 0; i < 100; i++) observeQuality(s, 45, 1, true);
  assert.equal(s.scale, 0.65);
  for (let i = 0; i < 17; i++) observeQuality(s, 20, 1, true);
  assert.equal(s.scale, 0.65);
  observeQuality(s, 20, 1, true);
  assert(s.scale > 0.65 && s.scale < 0.8);
  assert.equal(observeQuality(s, 50, 1, false), 1);
});
