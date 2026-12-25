import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { makeCaptions } from "./game/captions.js";

test("captions follow the speaker, survive passing them, and clear after dialog", () => {
  const box = { style: {}, offsetWidth: 200, offsetHeight: 40, setAttribute() {} };
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;
  globalThis.document = {
    createElement: () => box,
    body: { append() {} },
    getElementById: id => ({ getBoundingClientRect: () => id === "clock"
      ? { left: 26, bottom: 88 } : { left: 1030, bottom: 380 } }),
  };
  const camera = new PerspectiveCamera(65, 1280 / 720, 0.1, 50);
  camera.position.y = 1.6;
  camera.updateMatrixWorld();
  const captions = makeCaptions();
  const worker = { name: "Sunny", position: new Vector3(0, 0, -3) };
  captions.say("Slow down!", worker);
  const now = performance.now();
  function xy(mode = "play") {
    captions.frame(camera, mode, now);
    assert.equal(box.hidden, false);
    return box.style.transform.match(/-?\d+(?=px)/g).map(Number);
  }
  captions.frame(camera, "play", now, true);
  assert.equal(box.style.transform, "translate3d(26px,96px,0)");
  const [x, y] = xy();
  assert.equal(box.textContent, "Slow down!");
  assert.equal(x, 540);
  assert.ok(y < 320);
  worker.position.x = -1;
  assert.ok(xy()[0] < x);
  worker.position.z = 3;
  assert.equal(xy()[0], 12);
  worker.position.x = 1;
  assert.ok(xy()[0] + box.offsetWidth < 1030);
  assert.equal(captions.active(worker), true);
  captions.say("Ready?", new Vector3(0, 0, -1.6));
  assert.equal(captions.active(worker), false);
  assert.equal(box.textContent, "Ready?");
  assert.ok(xy("pay")[0] + box.offsetWidth < 1280 * 0.56);
  captions.frame(camera, "pay", now + 5000);
  assert.equal(box.hidden, true);
  captions.say("All set?", worker);
  captions.clear();
  assert.equal(box.hidden, true);
  assert.equal(captions.active(), false);
});
