import * as T from "three";
import { restocker } from "./game/restocker.js";
import { makeStock } from "./game/stock.js";
import { packSpec } from "./game/packaging.js";
import { goods } from "./game/market-data.js";

import { test } from "node:test";
import assert from "node:assert/strict";
import { basketClear } from "./game/shopper-basket.js";
import { restockStops, restockRoute } from "./game/restock-route.js";
import { restockSpot } from "./game/aisles.js";
const remote = { x: 19, z: 29 };
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test("Sunny completes both runs of shelves, stopping to face each product", () => {
  const pos = {},
    route = restockRoute(pos),
    seen = new Set();
  for (let i = 0; i < 100 * 30; i++) {
    const before = { ...pos };
    const s = route.update(1 / 30, remote, [], false);
    assert.ok(distance(before, pos) <= 1.021 / 30 && basketClear(pos.x, pos.z));
    assert.equal(s.breath, 0);
    if (s.time > 1 && s.time < 2.4) {
      assert.ok(distance(s.stop, pos) < 0.001);
      assert.ok(Math.abs(s.heading + Math.PI / 2) < 0.001);
      seen.add(s.stop.product);
    }
  }
  assert.equal(seen.size, 12);
  route.reset();
  assert.equal(distance(restockSpot, pos), 0);
});
test("Sunny waits then turns back for a blocked bay", () => {
  for (const runner of [true, false]) {
    const pos = {},
      route = restockRoute(pos),
      blocker = restockStops[1];
    let furthest = 0;
    for (let i = 0; i < 10 * 60; i++) {
      route.update(
        1 / 60,
        runner ? blocker : remote,
        runner ? [] : [blocker],
        false,
      );
      assert.ok(distance(pos, blocker) >= (runner ? 0.92 : 1.07));
      furthest = Math.max(furthest, distance(pos, restockSpot));
    }
    assert.ok(furthest > 1 && distance(pos, restockSpot) < furthest);
  }
});
test("Gum is limited to one or two nearby bubbles, with a cooldown, visibility and speech checks", () => {
  for (const count of [1, 2]) {
    const pos = {},
      route = restockRoute(pos, () => (count === 1 ? 0.01 : 0.99));
    let blows = 0,
      prev = false;
    for (let i = 0; i < 23 * 60; i++) {
      const s = route.update(1 / 60, { x: pos.x + 1.35, z: pos.z }, [], false);
      if (!prev && s.breath > 0) blows++;
      prev = s.breath > 0;
    }
    assert.equal(blows, count);
    route.reset();
    for (let i = 0; i < 150; i++) {
      assert.equal(
        route.update(1 / 60, { x: 8.1, z: pos.z }, [], false).breath,
        0,
      );
    }
    for (let i = 0; i < 60; i++)
      route.update(1 / 60, { x: 12, z: pos.z }, [], false);
    assert.ok(route.state.breath > 0.4);
    assert.equal(route.update(0.05, { x: 12, z: pos.z }, [], true).breath, 0);
    assert.equal(route.update(0.05, remote, [], false).breath, 0);
  }
});

test("Sunny hands each full-size pack to the matching shelf without claiming stock", (t) => {
  globalThis.__AUDIT__ = false;
  t.after(() => delete globalThis.__AUDIT__);
  const world = new T.Scene(),
    stock = makeStock(world, { shadowMap: {} });
  function put(o, x, y, z, p) {
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function mesh(g, m, x, y, z, p) {
    return put(
      new T.Mesh(
        g,
        m.isMaterial ? m : new T.MeshStandardMaterial({ color: m }),
      ),
      x,
      y,
      z,
      p,
    );
  }
  function oval(x, y, z, w, h, d, m, p) {
    const o = mesh(new T.SphereGeometry(), m, x, y, z, p);
    o.scale.set(w, h, d);
    return o;
  }
  const group = (x, y, z, p) => put(new T.Group(), x, y, z, p);
  for (const stop of restockStops) {
    const p = goods.find((q) => q.name === stop.product);
    const { width: w, height: h, depth: d } = packSpec(p);
    const unit = group(10.24, 1.0507 + h / 2, stop.z + 0.181, world);
    unit.name = p.name;
    unit.rotation.y = Math.PI / 2;
    mesh(new T.BoxGeometry(w, h, d), 0xee8844, 0, 0, 0, unit);
    stock.add(p, unit, 1);
  }
  const worker = restocker({
    world,
    group,
    mesh,
    oval,
    shade() {},
    paint: () => new T.Texture(),
    maps: { cotton: new T.Texture(), jeans: new T.Texture() },
    batch() {},
    stock,
  });
  stock.build();
  const items = new Set();
  for (let i = 0; i < 90 * 30; i++) {
    worker.update(1 / 30, remote);
    const s = worker.status;
    if (s.phase !== "shelve") continue;
    if (s.time >= 2.36 && s.time < 2.39) {
      const unit = stock.units.find((u) => u.name === s.product);
      assert.ok(unit);
      const parcel = worker.person.getObjectByName("Stocking " + unit.name);
      assert.ok(parcel.visible, unit.name);
      assert.ok(
        parcel.getWorldPosition(new T.Vector3()).distanceTo(unit.home) < 0.004,
        unit.name,
      );
      items.add(unit.name);
    }
    if (s.time > 2.42) {
      const unit = stock.units.find((u) => u.name === s.product);
      assert.ok(!unit.away);
      const { batch, index } = unit.parts[0],
        matrix = new T.Matrix4();
      batch.instances.getMatrixAt(index, matrix);
      assert.ok(
        new T.Vector3().setFromMatrixPosition(matrix).distanceTo(unit.home) <
          0.00001,
      );
    }
  }
  assert.equal(items.size, 12);
  worker.reset();
  for (let i = 0; i < 64; i++) worker.update(1 / 30, remote);
  const target = stock.units[0];
  stock.lift(target);
  worker.update(1 / 30, remote);
  assert.equal(worker.status.product, undefined);
  assert.ok(target.away);
  const { batch, index } = target.parts[0],
    matrix = new T.Matrix4();
  batch.instances.getMatrixAt(index, matrix);
  assert.equal(matrix.elements[0], 0);
  assert.equal(matrix.elements[12], 0);
  stock.restore(target);
  worker.reset();
  assert.equal(worker.status.product, "Pretzels");
});
