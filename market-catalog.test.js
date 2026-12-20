import { test } from "node:test";
import assert from "node:assert/strict";
import { goods, review } from "./game/market-data.js";
import { packed, packSpec } from "./game/packaging.js";
import { remainingSeconds, timeLabel } from "./game/clock.js";
import {
  assignment,
  chooseReaction,
  nextButcherLine,
} from "./game/reactions.js";
test("every aisle product has a fitted package or a dedicated counter model", () => {
  const specialized = [
    "meat",
    "bread",
    "fruit",
    "fish",
    "deli",
    "pastry",
    "prepared",
    "chiller",
    "cheesecase",
    "flowers",
    "candle",
    "wine",
  ];
  for (const p of goods) {
    if (!packed(p)) {
      assert(specialized.includes(p.kind), p.name);
      continue;
    }
    const { shape, width, height, depth } = packSpec(p);
    // The full-size Greek yogurt lid is circular. Allow for its full diameter.
    const maxDepth = shape === "greek" ? width : 0.155;
    assert(width <= 0.18 && height <= 0.31 && depth <= maxDepth, p.name);
  }
  assert.equal(goods.filter(packed).length, 102);
});
test("countdown extends without speeding up and sprinting through water costs ten", () => {
  assert.equal(timeLabel(remainingSeconds(0)), "5:00");
  assert.equal(timeLabel(remainingSeconds(299.8)), "0:01");
  assert.equal(remainingSeconds(300), 0);
  assert.equal(remainingSeconds(300, 1), 60);
  assert.equal(remainingSeconds(420, 2), 0);
  const list = goods.slice(0, 1);
  assert.equal(
    review(list, list, 90).score -
      review(list, list, 90, { wetCrossings: 2 }).score,
    10,
  );
});
test("dialogue changes on replay and a missing loaf differs from every wrong variety", () => {
  assert.equal(
    new Set(Array.from({ length: 6 }, (_, i) => assignment(i).text)).size,
    6,
  );
  assert.equal(
    new Set(Array.from({ length: 6 }, () => nextButcherLine().text)).size,
    6,
  );
  const bread = goods.filter((p) => p.family === "Bread");
  assert.equal(bread.length, 3);
  for (const p of bread) {
    const wrong = review([p], [bread.find((b) => p !== b)], 60);
    const a = chooseReaction(wrong, 60);
    assert.equal(a.key, p.name);
    assert.notEqual(a.text, chooseReaction(wrong, 60, a.voice).text);
    assert.equal(chooseReaction(review([p], [], 60), 60).key, "noBread");
  }
});

import { makePressure } from "./game/pressure.js";
test("last seconds still warn at checkout, pickup restores normal pace", () => {
  const pressure = makePressure();
  assert.equal(pressure(179, 8, 8, 121).stage, 0);
  assert.equal(pressure(180, 8, 8, 120).stage, 1);
  assert.equal(pressure(270, 8, 8, 30).stage, 2);
  assert.equal(pressure(296, 8, 8, 4).tick, true);
  assert.equal(pressure(296.01, 8, 8, 3.99).tick, false);
  assert.equal(pressure(297, 8, 8, 63).stage, 1);
  assert.equal(pressure(310, 8, 8, 50).breath, true);
  assert.equal(pressure(311, 8, 8, 109).breath, false);
});

import * as T from "three";
import { tailor } from "./game/tailor.js";
test("both cuffs sharing one fabric have valid texture coordinates", () => {
  const material = new T.MeshStandardMaterial();
  material.name = "Rib knit";
  const root = new T.Group();
  for (let i = 0; i < 2; i++) {
    const geo = new T.SphereGeometry(0.05);
    geo.deleteAttribute("uv");
    root.add(new T.Mesh(geo, material));
  }
  tailor(root, { jacket: new T.Texture() });
  for (const mesh of root.children) {
    const { uv, position } = mesh.geometry.attributes;
    assert.equal(uv.count, position.count);
    assert.ok(uv.array.every(Number.isFinite));
  }
});
