import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { makeGroundCues, floorMark, cueRange } from "./game/ground-cues.js";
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
    const mark = floorMark(routes[cues.group.children.indexOf(m)]);
    assert.deepEqual([x, z], mark.point);
    assert.equal(m.rotation.y, mark.angle);
  }
  return active;
}

test("radar returns the exact list entry for each fixed marker, even in one department", () => {
  const canvas = new Proxy({}, { get: () => () => {} });
  const ui = { radar: { getContext: () => canvas } };
  const camera = new T.PerspectiveCamera(52, 1.6, 0.025, 72);
  camera.position.set(counters[6].x, 1.602, counters[6].z+5.44);
  camera.rotation.set(-0.18, 0, 0, "YXZ");
  camera.updateMatrixWorld();
  const cues = makeGroundCues(new T.Scene());
  const selection = [0, 2, 4, 6].map((i) => counters[6].products[i]);
  for (const n of [4, 3, 2, 1]) {
    const here = [camera.position.x, camera.position.z];
    const paths = radar(ui, here, 0, selection.slice(0, n));
    cues.update(camera.position, 0, paths, 1000 - n * 70, camera);
    const active = verify(cues, here, paths);
    assert.equal(active.length, Math.min(n, 3));
    for (const [index, m] of active.entries()) {
      assert.equal(paths[index].item, selection[index]);
      assert.ok(m.children[0].visible);
      const point = m.position.clone().project(camera);
      assert.ok(Math.abs(point.x) < 0.94 && point.y < 0 && point.y > -0.75);
    }
  }
});

test("nearby arrows stay fixed through a full turn, fade with distance and disappear across the store", () => {
  const station = counters[0],
    item = station.products[0];
  const cues = makeGroundCues(new T.Scene());
  const [x, z] = floorMark({ item }).point;
  const marker = cues.group.children[0];
  let previous = Infinity;
  for (const distance of [2.4, 3.8, 5.1, 6.6]) {
    const pos = new T.Vector3(x, 1.602, z + distance);
    const paths = hints([pos.x, pos.z], [item]);
    for (let i = 0; i < 36; i++) {
      cues.update(pos, (i * Math.PI) / 18, paths, i * 16);
      assert.ok(marker.visible);
      assert.deepEqual([marker.position.x, marker.position.z], [x, z]);
      assert.equal(marker.rotation.y, 0);
    }
    assert.ok(marker.material.opacity < previous);
    previous = marker.material.opacity;
  }
  cues.update(new T.Vector3(0, 1.6, 4), 0, hints([0, 4], [item]), 5300);
  assert.ok(cues.group.children.every((m) => !m.visible));
  assert.ok(cueRange <= 7);
  for (const p of goods) {
    const [u, v] = floorMark({ item: p }).point;
    for (const dx of [-0.28, 0.28])
      for (const dz of [-0.28, 0.28]) assert.ok(free(u + dx, v + dz), p.name);
  }
});
test("floor marks remain clear of shelves throughout the store", () => {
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
