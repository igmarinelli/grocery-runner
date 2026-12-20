import test from "node:test";
import assert from "node:assert/strict";
import { routes, score, solve } from "./src/bench.js";
import { snapshot, readSnapshot, relevant } from "./src/room.js";
test("eight stops and a shortest walk on the test grid", () => {
  assert.equal(solve().meters, 238);
  for (const r of routes) {
    assert.equal(new Set(r.order).size, 8);
    assert.deepEqual([...r.order].sort(), [...routes[0].order].sort());
    assert.ok(r.meters >= 238);
  }
});
test("receipt and invalid runs", () => {
  const s = routes[1].seconds;
  assert.deepEqual(
    routes.map((r) => score(r.seconds)),
    [1150, 533, 199],
  );
  assert.equal(score(s, { asks: 1, doors: 1, bag: false }), 507);
  assert.equal(score(s, { valid: false }), null);
});
test("public pose does not carry private fields", () => {
  const a = {
    id: 1,
    x: 12.33,
    z: -2.345,
    y: 0,
    yaw: 0,
    action: 0,
    fill: 3,
    phase: 0,
    prop: 0,
    basket: ["tuna"],
  };
  const recv = readSnapshot(snapshot(50, [a]));
  assert.equal(recv.tick, 50);
  assert.ok(Math.abs(recv.players[0].z - a.z) < 0.006);
  assert.ok(!("basket" in recv.players[0]));
});
const crowd = Array.from({ length: 16 }, (_, id) => ({ id, x: id, z: 0 }));
test("seven rivals plus self, lane predecessor first", () => {
  const all = crowd.map((p) => ({ ...p }));
  Object.assign(all[0], { lane: 3, queueIndex: 2 });
  Object.assign(all[15], { lane: 3, queueIndex: 1 });
  assert.deepEqual(
    relevant(all, 0).map((p) => p.id),
    [15, 1, 2, 3, 4, 5, 6],
  );
  assert.equal(snapshot(1, relevant(all, 0)).byteLength, 92);
});
test("two metre preference for a rival already visible", () => {
  assert.deepEqual(
    relevant(crowd, 0, [8]).map((p) => p.id),
    [1, 2, 3, 4, 5, 6, 8],
  );
});
import { join, tick, receive } from "./src/presence.js";
test("passive heartbeats release a lane, warn and end even in a visible tab", () => {
  const p = join(4, 0);
  p.lane = 3;
  for (let t = 5; t <= 60; t += 5) receive(p, t, "heartbeat");
  assert.equal(p.status, "warning");
  assert.equal(p.remaining, 30);
  assert.equal(p.lane, null);
  for (let t = 65; t < 90; t += 5) receive(p, t, "heartbeat");
  receive(p, 90, "move");
  assert.equal(p.status, "ended");
  assert.equal(p.ranked, false);
});
test("input clears warning and a reconnect never restores the old lane", () => {
  const p = join(0, 0);
  for (let t = 5; t <= 60; t += 5) receive(p, t, "heartbeat");
  receive(p, 65, "confirm");
  assert.equal(p.status, "playing");
  p.lane = 3;
  receive(p, 66, "disconnect");
  receive(p, 85, "authenticatedResume");
  assert.equal(p.lane, null);
  assert.equal(p.status, "playing");
  receive(p, 86, "disconnect");
  receive(p, 106, "authenticatedResume");
  assert.equal(p.status, "ended");
});
test("silent socket expires, paid run survives", () => {
  const p = join(0, 0);
  tick(p, 10);
  assert.equal(p.status, "reconnecting");
  tick(p, 30);
  assert.equal(p.reason, "disconnected");
  const q = join(1, 0);
  q.paid = true;
  tick(q, 120);
  assert.notEqual(q.status, "ended");
});
