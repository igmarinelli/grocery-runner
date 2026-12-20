import { test } from "node:test";
import assert from "node:assert/strict";
import { makePressure } from "./game/pressure.js";
import { inBasket, isBasketOpen } from "./game/basket-look.js";

test("only new progress resets urgency, and a complete list stops ticking", () => {
  const update = makePressure();
  assert.equal(update(12.99, 0, 9).stage, 0);
  assert.equal(update(13, 0, 9).tick, true);
  assert.equal(update(13.1, 0, 9).tick, false);
  assert.equal(update(25, 0, 9).remind, true);
  assert.equal(update(26, 0, 9).remind, false);
  assert.equal(update(27, 1, 9).stage, 0);
  assert.equal(update(35, 0, 9).stage, 0);
  assert.equal(update(40, 1, 9).stage, 1);
  assert.equal(update(52, 1, 9).stage, 2);
  assert.equal(update(53, 9, 9).stage, 0);
  assert.equal(update(99, 9, 9).tick, false);
});

test("low shelves stay accessible and every side of the basket permits exit", () => {
  assert.equal(isBasketOpen(false, -1.04), false);
  assert.equal(isBasketOpen(false, -1.08), true);
  assert.equal(isBasketOpen(true, -1.01), true);
  assert.equal(isBasketOpen(true, -0.87), false);
  for (const height of [640, 720, 1080]) {
    const inside = (x, y) => inBasket(x * height, y * height, height);
    for (const x of [-0.24, 0.24])
      for (const y of [-0.14, 0.21]) assert(inside(x, y));
    for (const [x, y] of [
      [-0.31, 0],
      [0.31, 0],
      [0, -0.2],
      [0, 0.26],
    ])
      assert(!inside(x, y));
  }
});
