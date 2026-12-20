import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { free, review } from "./game/market-data.js";
import { makeWetFloor, makeWetZone } from "./game/wet-floor.js";

test("the wet floor moves between cold sections and charges once per run, even after leaving and sprinting back", () => {
  const zone = makeWetZone(() => 0);
  let previous;
  for (let i = 0; i < 5; i++) {
    zone.reset();
    assert.notEqual(zone.station, previous);
    previous = zone.station;
    const [x, z] = zone.center;
    assert.ok(free(x, z));
    const a = zone.station.angle;
    const at = (d) => [x + Math.cos(a) * d, z - Math.sin(a) * d];
    const step = (from, to, sprint = true) =>
      zone.step(...at(from), ...at(to), sprint);
    assert.equal(step(-1.6, 1.6, false), false);
    assert.equal(step(1.6, 0), true);
    assert.equal(step(0, 0.15), false);
    assert.equal(step(0.15, 0.16, false), false);
    assert.equal(step(0.16, 0.18), false);
    assert.equal(step(0.18, -1.6), false);
    assert.equal(step(-1.6, 1.6), false);
    assert.equal(step(1.6, 0, false), false);
    assert.equal(step(0, 0), false);
    assert.equal(step(0, 0.1), false);
  }
  assert.equal(
    review([], [], 10).score - review([], [], 10, { wetCrossings: 3 }).score,
    10,
  );
});

test("wet patch geometry is walkable and the caution sign sits against its case", () => {
  const world = new T.Scene();
  function group(x, y, z, parent) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function mesh(geometry, material, x, y, z, parent) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (x, y, z, w, h, d, m, parent) =>
    mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color: m }),
      x,
      y,
      z,
      parent,
    );
  const wet = makeWetFloor({
    world,
    group,
    mesh,
    box,
    paint: () => new T.Texture(),
  });
  const patch = world.children[0],
    sign = patch.children.at(-1),
    surface = patch.children[0];
  const p = new T.Vector3(),
    v = surface.geometry.attributes.position;
  for (let i = 0; i < 20; i++) {
    wet.reset();
    world.updateMatrixWorld(true);
    for (let j = 0; j < v.count; j++) {
      p.fromBufferAttribute(v, j).applyMatrix4(surface.matrixWorld);
      assert.ok(free(p.x, p.z), wet.station.kind);
    }
    const bounds = new T.Box3().setFromObject(sign);
    for (const x of [bounds.min.x, bounds.max.x])
      for (const z of [bounds.min.z, bounds.max.z])
        assert.ok(!free(x, z), wet.station.kind);
    assert.ok(bounds.min.y >= -0.01);
    assert.ok(bounds.max.y > 0.5);
  }
});
