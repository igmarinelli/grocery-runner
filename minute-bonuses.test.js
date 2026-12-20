import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { makeMinuteBonuses, minuteLocations } from "./game/minute-bonuses.js";
import { makeWetZone } from "./game/wet-floor.js";
import { free, entry } from "./game/market-data.js";
import { directions } from "./game/paths.js";

test("one or two time bonuses land on reachable aisle floor with space on every side", () => {
  const sizes = new Set(),
    aisles = new Set();
  let seed = 12345678;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wet = makeWetZone(random);
  const route = directions(entry);
  for (let i = 0; i < 500; i++) {
    wet.reset();
    const spots = minuteLocations(wet.center, random);
    sizes.add(spots.length);
    for (const [x, z] of spots) {
      aisles.add(x);
      assert.ok(Math.hypot(x - wet.center[0], z - wet.center[1]) >= 3.6);
      assert.ok(Number.isFinite(route([x, z]).distance));
      for (const dx of [-0.59, 0.59])
        for (const dz of [-0.59, 0.59]) assert.ok(free(x + dx, z + dz));
    }
    if (spots.length === 2)
      assert.ok(
        Math.hypot(spots[0][0] - spots[1][0], spots[0][1] - spots[1][1]) >= 7,
      );
  }
  assert.deepEqual([...sizes].sort(), [1, 2]);
  assert.ok(aisles.size >= 5);
  for (const [x, z] of minuteLocations(null, () => 0)) {
    const avoided = minuteLocations([x, z], () => 0);
    assert.ok(avoided.every(([u, v]) => Math.hypot(x - u, z - v) >= 3.6));
  }
});

test("collectibles float, rotate and disappear exactly once on actual movement", () => {
  const world = new T.Scene();
  const bonuses = makeMinuteBonuses({
    world,
    paint: () => new T.Texture(),
    shade: () => {},
  });
  assert.equal(bonuses.locations.length, 0);
  bonuses.reset([18, 27]);
  const locations = bonuses.locations;
  const coin = world.children[0].children[0];
  const initial = coin.position.y;
  for (const child of coin.children) {
    child.geometry.computeBoundingSphere();
    assert.ok(child.geometry.boundingSphere.radius > 0);
  }
  for (const [x, z] of locations) {
    assert.equal(bonuses.update(0.25, x, z, x, z), false);
    assert.notEqual(coin.rotation.y, 0);
    assert.notEqual(coin.position.y, initial);
    assert.equal(
      bonuses.update(0.016, x + 0.65, z + 1, x + 0.65, z - 1),
      false,
    );
    assert.ok(bonuses.update(0.016, x, z + 1, x, z - 1));
    assert.equal(bonuses.update(0.016, x, z - 1, x, z + 1), false);
  }
  assert.equal(bonuses.locations.length, 0);
  bonuses.reset([18, 27]);
  assert.ok(bonuses.locations.length > 0);
});
