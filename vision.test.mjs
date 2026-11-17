import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const load = async (file) =>
  import(
    "data:text/javascript;base64," +
      Buffer.from(stripTypeScriptTypes(readFileSync(file, "utf8"))).toString(
        "base64",
      )
  );
const g = await load("src/game/vision/gestures.ts"),
  { controls: c } = await load("src/game/input/controls.ts");
test("confirmation pulses latch, tracking loss neutralizes, mirrors steering", () => {
  let s = g.createFilter(),
    o = { valid: true, angle: 0.3, height: 0.5, gesture: "high", points: [] };
  assert.equal(g.interpret(s, o, 0, 0, 0.6, 0.08, false).pulse, false);
  assert.equal(g.interpret(s, o, 500, 0, 0.6, 0.08, false).pulse, true);
  assert.equal(g.interpret(s, o, 1000, 0, 0.6, 0.08, false).pulse, false);
  assert(g.interpret(g.createFilter(), o, 0, 0, 0.6, 0.08, true).steer < 0);
  assert.equal(
    g.interpret(s, { ...o, valid: false }, 1100, 0, 0.6, 0.08, false).gesture,
    "lost",
  );
});
test("analog camera input is bounded and keyboard overrides steering independently", () => {
  c.clear();
  c.analog("vision", { steer: 0.4, throttle: 1 });
  assert.equal(c.read().steer, 0.4);
  c.set("key", "left", true);
  assert.equal(c.read().steer, -1);
  c.release("vision");
  assert.equal(c.read().throttle, 0);
  assert.equal(c.read().steer, -1);
  c.clear();
  assert.equal(c.read().steer, 0);
});
test("missing hands and low-visibility pose cannot drive", () => {
  assert.equal(g.observe("hands", []).valid, false);
  assert.equal(
    g.observe("pose", [Array(33).fill({ x: 0, y: 0, visibility: 0.1 })]).valid,
    false,
  );
});
test("camera stop discards only its own queued gesture while normal publication preserves taps", () => {
  c.clear();
  c.set("vision", "action", true);
  c.release("vision");
  assert(c.read().transform);
  c.set("keyboard", "jump", true);
  c.release("vision", true);
  assert.equal(c.read().transform, false);
  assert(c.read().jump);
  c.clear();
});
