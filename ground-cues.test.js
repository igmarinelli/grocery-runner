import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { makeGroundCues } from "./game/ground-cues.js";
import { clear, hints, radar } from "./game/paths.js";
import { counters, entry, free, goods } from "./game/market-data.js";

function verify(cues, here, routes) {
  const active = cues.group.children.filter((m) => m.visible);
  for (const [index, m] of active.entries()) {
    const { x, y, z } = m.position;
    assert.ok(
      y > 0 && y < 0.025 && m.material.depthTest && !m.material.depthWrite,
    );
    assert.ok(clear(here, [x, z]));
    const radius = 0.35 * m.scale.x;
    for (const dx of [-radius, radius])
      for (const dz of [-radius, radius]) assert.ok(free(x + dx, z + dz));
    for (const other of active.slice(0, index))
      assert.ok(
        m.position.distanceTo(other.position) >
          0.35 * (m.scale.x + other.scale.x),
      );
    const bend = routes[cues.group.children.indexOf(m)].path[0];
    const expected = new T.Vector3(bend[0] - here[0], 0, bend[1] - here[1]);
    if (expected.length() > 0.08)
      assert.ok(
        new T.Vector3(0, 0, -1)
          .applyQuaternion(m.quaternion)
          .dot(expected.normalize()) > 0.999,
      );
  }
  return active;
}

test("radar returns routes without DOM markers, and duplicate turns stay separate on the entry floor", () => {
  const canvas = new Proxy({}, { get: () => () => {} });
  const ui = { radar: { getContext: () => canvas } };
  const camera = new T.PerspectiveCamera(52, 1.6, 0.025, 72);
  camera.position.set(entry[0], 1.602, entry[1]);
  camera.rotation.set(-0.018, 0.32, 0, "YXZ");
  camera.updateMatrixWorld();
  const cues = makeGroundCues(new T.Scene());
  for (const n of [4, 3, 2, 1, 0]) {
    const paths = radar(ui, entry, 0.32, goods.slice(0, n));
    cues.update(camera.position, 0.32, paths, 1000 - n * 70);
    const active = verify(cues, entry, paths);
    assert.equal(active.length, n ? Math.min(n, 3) : 1);
    for (const [index, m] of active.entries()) {
      const point = m.position.clone().project(camera);
      assert.ok(Math.abs(point.x) < 0.94 && point.y < 0 && point.y > -0.95);
      if (index)
        assert.ok(m.material.opacity < active[index - 1].material.opacity);
    }
  }
});

test("turns follow walkable routes and clear shelf footprints throughout the store", () => {
  const cues = makeGroundCues(new T.Scene());
  let now = 0;
  for (const station of counters) {
    const here = station.approach;
    const pos = new T.Vector3(here[0], 1.602, here[1]);
    const paths = hints(here, [
      goods[0],
      counters[2].products[0],
      counters[5].products[0],
    ]);
    for (let i = 0; i < 36; i++) {
      cues.update(pos, (i * Math.PI) / 18, paths, (now += 16));
      verify(cues, here, paths);
    }
  }
});
