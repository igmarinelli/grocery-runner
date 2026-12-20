import test from "node:test";
import assert from "node:assert/strict";
import { restockSpot } from "./game/aisles.js";
import { counters, goods, free, entry } from "./game/market-data.js";
import { clearance } from "./game/crowd.js";
import { directions, clear } from "./game/paths.js";

test("the western aisles group personal care and household products opposite produce", () => {
  const racks = counters.filter((s) => ["can", "box"].includes(s.kind));
  assert.equal(new Set(racks.map((s) => s.x + "," + s.z)).size, 14);
  const care = [
    "Hand soap",
    "Toothpaste",
    "Dental floss",
    "Tissues",
    "Cotton pads",
    "Bandages",
    "Sponges",
    "Dish tabs",
    "Trash bags",
    "Wax paper",
    "Foil",
    "Dryer sheets",
  ];
  const produce = counters.filter((s) => s.kind === "fruit");
  for (const name of care) {
    const p = goods.find((p) => p.name === name);
    const s = counters[p.station];
    assert.ok(["Wellness", "Home care"].includes(s.name));
    for (const fruit of produce)
      assert.ok(fruit.x - fruit.width / 2 - s.x - s.width / 2 > 22, name);
  }
  assert.ok(
    racks
      .filter((s) => s.x === 9.5)
      .every((s) => ["Sparkling water", "Snacks"].includes(s.name)),
  );
});

test("all 164 products retain a walkable approach, including both long shelf faces", () => {
  assert.equal(goods.length, 164);
  assert.equal(new Set(goods.map((p) => p.name)).size, 164);
  const route = directions(entry);
  const check = (q, name) => {
    assert.ok(free(...q), name);
    assert.ok(Number.isFinite(route(q).distance), name);
  };
  for (const s of counters) {
    for (const [i, p] of s.products.entries()) {
      assert.equal(p.i, i);
      assert.equal(counters[p.station], s);
      check(s.at(p.u, s.kind === "fish" ? 1.46 : 2.1), p.name);
    }
    if (!["box", "can"].includes(s.kind)) continue;
    for (const side of [-1, 1]) {
      const x = s.x + side * 2.39;
      const front = [x, s.z - 0.51],
        rear = [x, s.z - 7.31];
      check(front, s.name);
      check(rear, s.name);
      assert.ok(clear(front, rear), s.name);
      for (let j = 0; j < 36; j++) {
        const z = s.z - 3.91 - side * (j - 17.5) * 0.194;
        assert.ok(free(x, z), s.name);
        assert.ok(
          Math.hypot(restockSpot.x - x, restockSpot.z - z) > clearance,
          s.name,
        );
      }
    }
  }
  assert.ok(free(restockSpot.x, restockSpot.z));
  const product = goods.find((p) => p.name === restockSpot.product);
  assert.equal(counters[product.station].name, "Snacks");
});
