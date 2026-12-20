import test from "node:test";
import assert from "node:assert/strict";
import { butcherShape, butcherMouth } from "./butcher-speech.js";

test("Leon follows each recorded greeting and releases back to his smile", () => {
  for (const clip of [9, 41, 42, 43, 44, 45]) {
    const poses = Array.from({ length: 400 }, (_, i) =>
      butcherShape(clip, i / 100),
    );
    assert.deepEqual(poses[0], [1, 0]);
    assert.deepEqual(poses.at(-1), [1, 0]);
    assert.ok(poses.some(([gap]) => gap < 0.05));
    assert.ok(poses.some(([, rounded]) => rounded > 0.8));
    assert.ok(
      poses.every(
        ([gap, rounded]) =>
          gap >= 0 && gap <= 1.15 && rounded >= 0 && rounded <= 1,
      ),
    );
  }
  assert.equal(butcherShape(9, undefined), null);
  assert.equal(butcherShape(10, 1), null);
  const material = {},
    shader = { uniforms: {}, fragmentShader: "#include <map_fragment>" };
  const pose = butcherMouth(material);
  material.onBeforeCompile(shader);
  const { lipA, roundness } = shader.uniforms;
  pose(butcherShape(9, 0.64), 0.8);
  assert.equal(lipA.value, 0);
  pose(null, 0.35);
  assert.ok(roundness.value > 0);
  pose(null, 0);
  assert.deepEqual([lipA.value, roundness.value], [1, 0]);
});
