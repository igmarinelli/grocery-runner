import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  unpackLayout,
  unpackLens,
  unpackPose,
  bagPosition,
} from "./unpack-layout.js";
const camera = new T.PerspectiveCamera(33, 1, 0.02, 16);
const v = new T.Vector3();
function footprint(slot, pose) {
  const x = pose.x,
    z = pose.z,
    s = Math.sin(pose.yaw),
    c = Math.cos(pose.yaw);
  const a = {
    left: Infinity,
    right: -Infinity,
    top: -Infinity,
    bottom: Infinity,
  };
  function point(dx, y, dz) {
    v.set(x + c * dx + s * dz, y, z + c * dz - s * dx).project(camera);
    a.left = Math.min(a.left, v.x);
    a.right = Math.max(a.right, v.x);
    a.top = Math.max(a.top, v.y);
    a.bottom = Math.min(a.bottom, v.y);
  }
  for (const i of [-0.5, 0.5])
    for (const j of [-0.5, 0.5]) {
      for (const k of [-0.5, 0.5])
        point(i * slot.width, pose.y + k * slot.height, j * slot.depth);
      if (pose.shadow > 0) {
        const dx = i * slot.shadeWidth * pose.shadow,
          dz = j * slot.shadeDepth * pose.shadow;
        v.set(
          slot.x + Math.cos(slot.yaw || 0) * dx + Math.sin(slot.yaw || 0) * dz,
          0.001,
          slot.z + Math.cos(slot.yaw || 0) * dz - Math.sin(slot.yaw || 0) * dx,
        ).project(camera);
        a.left = Math.min(a.left, v.x);
        a.right = Math.max(a.right, v.x);
        a.top = Math.max(a.top, v.y);
        a.bottom = Math.min(a.bottom, v.y);
      }
    }
  return a;
}
const overlap = (a, b) =>
  a.left < b.right && a.right > b.left && a.bottom < b.top && a.top > b.bottom;
function lens(layout, aspect, progress) {
  const cam = unpackLens(layout, aspect, progress);
  camera.aspect = aspect;
  camera.position.set(cam.x, cam.y, cam.z);
  camera.lookAt(cam.x, cam.targetY, cam.targetZ);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return cam;
}
test("even the maximum envelope clears every other purchase during flight and after landing", () => {
  for (let n = 1; n <= 16; n++) {
    const layout = unpackLayout(
      Array.from({ length: n }, () => ({ x: 0.19, y: 0.24, z: 0.149 })),
    );
    for (const aspect of [0.75, 1, 1.15, 16 / 9, 2.4]) {
      for (let f = 0; f <= 180; f++) {
        const t = (layout.duration * f) / 180;
        const cam = lens(layout, aspect, f / 180);
        const projections = [];
        const bag = footprint(
          {
            ...bagPosition,
            yaw: 0.18,
            width: 0.347,
            depth: 0.369,
            height: 0.415,
            shadeWidth: 0.456,
            shadeDepth: 0.372,
          },
          { ...bagPosition, y: 0.208, yaw: 0.18, shadow: 1 },
        );
        assert(bag.left > -0.995, JSON.stringify({ n, aspect, f, bag }));

        for (const [j, slot] of layout.objects.entries()) {
          const pose = unpackPose(slot, t, cam);
          if (!pose.visible) continue;
          const rect = footprint(slot, pose);
          assert(
            rect.left > -0.995 &&
              rect.right < 0.995 &&
              rect.bottom > -0.995 &&
              rect.top < 0.995,
            JSON.stringify({ n, j, f, rect }),
          );
          if (pose.landed)
            assert(!overlap(bag, rect), JSON.stringify({ n, j, f, bag, rect }));
          for (const [k, prev] of projections.entries())
            assert(
              !overlap(rect, prev),
              JSON.stringify({ n, j, k, f, rect, prev }),
            );
          projections.push(rect);
        }
      }
    }
  }
});

test("mixed groceries rise upright through the bag before moving, then land flush on the counter", () => {
  // Wide bread, flat wrapped cut, tall bottle, little fruit and a box.
  const examples = [
    [0.42, 0.115, 0.126],
    [0.255, 0.097, 0.194],
    [0.104, 0.348, 0.104],
    [0.076, 0.084, 0.085],
    [0.158, 0.262, 0.074],
  ];
  for (let n = 1; n <= 16; n++) {
    const sizes = Array.from({ length: n }, (_, i) => {
      const [x, y, z] = examples[i % examples.length];
      return { x, y, z };
    });
    const layout = unpackLayout(sizes);
    assert(layout.duration < 3.36);
    const cam = lens(layout, 16 / 9, 0.5);
    for (const slot of layout.objects) {
      assert(
        slot.width <= 0.190001 &&
          slot.depth <= 0.149001 &&
          slot.height <= 0.240001,
      );
      for (let f = 0; f <= 120; f++) {
        const pose = unpackPose(slot, slot.at + (slot.flight * f) / 120, cam);
        const bottom = pose.y - slot.height / 2;
        assert(bottom > 0.00199);
        if (bottom < 0.415) {
          if (pose.x === bagPosition.x) {
            assert.equal(pose.z, bagPosition.z);
            assert.equal(pose.yaw, 0.18);
            assert(slot.width < 0.32 && slot.depth < 0.26);
          } else {
            // The rotated carry bag and handles extend at most 21 cm to the right.
            assert(pose.x - slot.width / 2 > bagPosition.x + 0.21);
          }
        }
      }
      const pose = unpackPose(slot, layout.duration, cam);
      assert(pose.landed && pose.shadow === 1);
      assert(Math.abs(pose.x - slot.x) + Math.abs(pose.z - slot.z) < 1e-8);
      assert(Math.abs(pose.y - slot.height / 2 - 0.002) < 1e-8);
    }
  }
});
