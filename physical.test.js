import { test } from "node:test";
import assert from "node:assert/strict";
import {
  entry,
  counters,
  lanes,
  goods,
  free,
  perimeter,
  fixtures,
} from "./game/market-data.js";
import { directions, clear, radar } from "./game/paths.js";

test("the side windows, storefront and rear wall stop movement only at their actual edges", () => {
  for (const [a, b] of [
    [
      [19.2, 17],
      [21.8, 17],
    ],
    [
      [-19.7, 17],
      [-21.8, 17],
    ],
    [
      [16, 28.5],
      [16, 31.95],
    ],
    [
      [18, 3],
      [18, -1.89],
    ],
    [
      [11, 31],
      [17, 31],
    ],
    [
      [-11.3, -1],
      [-12.6, -1],
    ],
    [
      [-18, 12 + 2],
      [-16, 12 + 2],
    ],
  ]) {
    assert.ok(clear(a, b), [a, b].join());
    assert.ok(free(...b));
  }
  for (const p of [
    [22.21, 17],
    [-22.21, 17],
    [18, -2.15],
    [15, 32.21],
  ]) {
    assert.ok(!free(...p));
    assert.ok(!clear(entry, p));
  }
});

test("fixture collision covers both faces, wall cases, potted plants and the L-shaped checkout", () => {
  for (const station of counters) {
    assert.ok(!free(station.x, station.z), station.name);
    assert.ok(free(...station.approach), station.name);
    if (["can", "box"].includes(station.kind)) {
      assert.ok(!free(...station.at(0, -7.55)));
      assert.ok(free(...station.at(0, -8.04)));
      assert.ok(free(...station.at(1.34, -3.91)));
    }
  }
  for (const p of [
    [1.84, -1.47],
    [-1.84, -1.47],
    [2.25, 0],
    [-7, -1.69],
    [6.32, -1.839],
    [-18.6, -1.84],
    [12.3, -1.84],
    [-12.6, -1.84],
    [3.23, 0.19],
    [-9.6, 0.19],
    [19.18 + 0.417, 14.99],
    [19.18, 14.99 + 0.417],
    [19.18 - 0.417, 14.99 - 0.417],
  ])
    assert.ok(!free(...p), p.join());
  assert.ok(clear([19.18, 14.99], [19.18, 13.4]));
  for (const { x, z } of lanes) {
    assert.ok(!free(x, z));
    assert.ok(!free(x + 1.301, z + 1.234));
    assert.ok(free(x, z + 1.068));
    assert.ok(clear([x + 2.6, z - 1.6], [x + 2.6, 31.94]));
  }
});

test("routes reach all interaction positions, both sides of the old floor limits and each till", () => {
  const route = directions(entry);
  const destinations = [
    ...goods.map((p) =>
      counters[p.station].at(p.u, p.kind === "fish" ? 1.46 : 2.1),
    ),
    ...lanes.map((l) => [l.x, l.z - 1.63]),
    ...lanes.map((l) => [l.x, l.z + 1.068]),
    [21.75, 16.9],
    [-21.75, 17],
    [17, -1.82],
    [15, 31.85],
    [-18.6, -1.2],
    [12.3, -1.2],
    [2, -1.91],
  ];
  for (const target of destinations) {
    const { path, distance } = route(target);
    assert.ok(Number.isFinite(distance), target.join());
    assert.deepEqual(path.at(-1), target);
    let at = entry;
    for (const to of path) {
      assert.ok(clear(at, to));
      assert.ok(clear(to, at));
      at = to;
    }
  }
  assert.deepEqual(route([0, 0]).path, []);
});

test("minimap traces physical fixtures without adding clearance margins", () => {
  const rectangles = [];
  let outline;
  const ctx = new Proxy(
    {
      fillRect: (...args) => rectangles.push(args),
      strokeRect: (...args) => (outline = args),
    },
    { get: (target, key) => target[key] ?? (() => {}) },
  );
  radar({ radar: { getContext: () => ctx } }, entry, 0, []);
  const dimensions = ([x, z, u, v]) => [x, z, u - x, v - z];
  assert.deepEqual(rectangles, fixtures.map(dimensions));
  assert.deepEqual(outline, dimensions(perimeter));
});
