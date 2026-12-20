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
  assert.ok(cueRange <= 10);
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

test("both sides of an aisle have fixed marks that brighten from ten metres away", () => {
  const item = goods.find(p => p.name === "Cereal");
  const station = counters[item.station];
  const cues = makeGroundCues(new T.Scene());
  for (const side of [-1, 1]) {
    const x = station.x + side * 1.8;
    const mark = floorMark(hints([x, 17], [item])[0]);
    assert.equal(mark.angle, side * Math.PI / 2);
    assert.equal(mark.point[1], station.z - 3.91 + side * 0.582);
    let opacity = 0;
    for (const step of [10.5, 9.1, 7, 5, 3, 1]) {
      const z = mark.point[1] - step;
      const paths = hints([x, z], [item]);
      assert.deepEqual(floorMark(paths[0]), mark);
      cues.update(new T.Vector3(x, 1.602, z), Math.PI, paths, 0);
      const active = verify(cues, [x, z], paths);
      if (step > cueRange) assert.equal(active.length, 0);
      else {
        assert.equal(active.length, 1);
        assert.ok(active[0].material.opacity > opacity);
        opacity = active[0].material.opacity;
      }
    }
    assert.deepEqual(floorMark(hints([x, mark.point[1] + 1], [item])[0]), mark);
  }
});
