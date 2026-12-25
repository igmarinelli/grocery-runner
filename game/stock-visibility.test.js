import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { behindAisle } from "./stock-visibility.js";

const box = (x, y, z, w, h, d) =>
  new Box3(new Vector3(x, y, z), new Vector3(x + w, y + h, z + d));
const panels = [box(-0.5, 0, -3, 1, 2.2, 6)];
test("a solid aisle hides only fully occluded stock, from either side", () => {
  for (const side of [-1, 1]) {
    const eye = new Vector3(side * 2, 1.6, 0);
    const stock = box(-side * 3, 0.1, -2, 0.5, 2, 4);
    assert.ok(behindAisle(eye, stock, panels));
    assert.ok(!behindAisle(eye, stock, []));
    assert.ok(!behindAisle(eye, box(-1, 0.1, -2, 2, 2, 4), panels));
    assert.ok(!behindAisle(eye, box(-side * 3, 0, 0, 0.5, 3, 1), panels));
    eye.z = 5;
    assert.ok(!behindAisle(eye, stock, panels));
    eye.set(side * 2, 4, 0);
    assert.ok(!behindAisle(eye, stock, panels));
  }
});
