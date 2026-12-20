import test from "node:test";
import assert from "node:assert/strict";
import { makeCrowd, clearance } from "./game/crowd.js";
import { entry, free } from "./game/market-data.js";

const point = (x, z) => ({ x, z });
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const open = () => true;
const aisle = [-4, 0, 4, 0, 0];

test("sprinting, crouching and jumping never bypass shoppers, staff or fixtures", () => {
  for (const height of [1.21, 1.602, 2.1]) {
    const runner = { x: -3, z: 0, y: height };
    const shopper = point(0, 0);
    const staff = point(-3, -3);
    const crowd = makeCrowd([shopper]);
    crowd.move(runner, 7, 0, open, [staff]);
    assert.ok(runner.x <= -clearance && runner.x > -0.88);
    assert.equal(runner.y, height);
    runner.x = -3;
    crowd.move(runner, 0, -6, open, [staff]);
    assert.ok(runner.z >= -3 + clearance && runner.z < -2.1);
    crowd.move(runner, 0, 5, (x, z) => z < 0.4 || z > 0.8, [staff]);
    assert.ok(runner.z < 0.4);
  }
});

test("yield to a runner, even when browsing in a narrow aisle", () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.06]) {
    const runner = point(-3, 0);
    const shopper = point(0, 0);
    const narrow = (x, z) => Math.abs(z) < 0.46;
    const crowd = makeCrowd([shopper], narrow, [aisle]);
    crowd.reset(() => 0.5);
    crowd.agents[0].pause = 1.8;
    for (let i = 0; i < 2 / dt; i++) {
      const before = { ...shopper };
      crowd.move(runner, dt * 4.8, 0);
      assert.ok(distance(runner, shopper) >= clearance);
      crowd.update(dt, runner);
      assert.ok(distance(runner, shopper) >= clearance);
      assert.ok(narrow(shopper.x, shopper.z) && narrow(runner.x, runner.z));
      assert.ok(distance(shopper, before) <= 1.36 * dt);
    }
    assert.ok(runner.x > shopper.x + 1);
  }
});

test("opposing shoppers pass each other, a stationary runner and staff", () => {
  const runner = point(0, 0),
    staff = point(10, 0);
  const a = {},
    b = {},
    c = {},
    d = {};
  const crowd = makeCrowd([a, b, c, d], open, [
    [-4, 3, 4, 3, 0],
    [-4, 3, 4, 3, 0],
    aisle,
    [6, 0, 14, 0, 0],
  ]);
  let i = 0;
  const values = [
    0, 0.05, 0.6, 0.5, 0, 0.95, 0.4, 0.5, 0, 0.05, 0.6, 0.5, 0, 0.05, 0.6, 0.5,
  ];
  crowd.reset(() => values[i++]);
  const all = [a, b, c, d, runner, staff];
  for (let tick = 0; tick < 6 * 60; tick++) {
    crowd.move(runner, 0, 0, open, [staff]);
    crowd.update(1 / 60, runner);
    for (const [j, p] of all.entries())
      for (const q of all.slice(j + 1)) {
        assert.ok(distance(p, q) >= clearance);
      }
  }
  assert.ok(a.x > 2 && b.x < -2 && c.x > 2 && d.x > 12);
});

test("shoppers turn back when a single-file corridor is blocked", () => {
  const runner = point(0, 0),
    shopper = {};
  const crowd = makeCrowd([shopper], (x, z) => Math.abs(z) < 0.22, [aisle]);
  crowd.reset(() => 0.62);
  shopper.x = -2;
  for (let tick = 0; tick < 5 * 60; tick++) {
    crowd.update(1 / 60, runner);
    assert.ok(shopper.x <= -clearance);
  }
  assert.ok(shopper.x < -3);
});

test("market routes start clear and stay walkable at each frame", () => {
  const player = point(...entry),
    people = [{}, {}, {}];
  const crowd = makeCrowd(people);
  const seen = new Set();
  let seed = 36576;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) {
    crowd.reset(rand);
    for (const agent of crowd.agents) seen.add(agent.route);
    assert.equal(new Set(crowd.agents.map((a) => a.route)).size, 3);
    const all = [...people, player];
    for (const [j, p] of all.entries())
      for (const q of all.slice(j + 1)) assert.ok(distance(p, q) >= 1.75);
    for (let tick = 0; tick < 500; tick++) {
      const before = people.map((p) => ({ ...p }));
      crowd.update(0.05, player);
      for (const [j, p] of people.entries()) {
        assert.ok(free(p.x, p.z));
        assert.ok(distance(p, before[j]) <= 1.36 * 0.05);
        for (const q of all.slice(j + 1))
          assert.ok(distance(p, q) >= clearance);
      }
    }
  }
  assert.equal(seen.size, 6);
});
