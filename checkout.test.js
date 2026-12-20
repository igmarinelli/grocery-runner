import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { checkoutShift, approachLane } from "./game/checkout.js";
import { lanes, entry } from "./game/market-data.js";
import { hints } from "./game/paths.js";

test("a single register is staffed for the whole run and every route leads to it", () => {
  for (const [i, expected] of lanes.entries()) {
    const cashier = new Vector3();
    const changes = [];
    const shift = checkoutShift(lanes, cashier, lane => changes.push(lane),
      () => (i + 0.5) / lanes.length);
    shift.start();
    assert.equal(shift.openLane, expected);
    const target = [expected.x, expected.z - 1.6];
    for (const bay of lanes) {
      const here = { x: bay.x, z: bay.z - 1.63 };
      assert.equal(approachLane(lanes, here, 1), bay);
      assert.equal(approachLane(lanes, here, -1), undefined);
      assert.equal(approachLane(lanes, {x: bay.x, z: bay.z + 1}, 1), undefined);
      const routes = hints([here.x, here.z], [], shift.openLane);
      assert.equal(routes.length, 1);
      assert.deepEqual(routes[0].path.at(-1), target);
      assert.deepEqual(cashier.toArray(), [expected.x + 0.23, 0, expected.z + 0.74]);
      assert.equal(shift.openLane, expected);
    }
    assert.deepEqual(changes, [expected]);
    shift.start();
    assert.notEqual(shift.openLane, expected);
    assert.deepEqual(changes, [expected, shift.openLane]);
    assert.deepEqual(hints(entry, [], shift.openLane)[0].path.at(-1),
      [shift.openLane.x, shift.openLane.z - 1.6]);
  }
});
