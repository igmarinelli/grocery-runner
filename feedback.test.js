import { test } from "node:test";
import * as T from "three";
import { makeMotion } from "./game/motion.js";
import assert from "node:assert/strict";
import { makePressure } from "./game/pressure.js";
import { basketPointer, isBasketOpen, carryThreshold } from "./game/basket-look.js";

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

test("low shelves stay accessible and deliberate swipes can exit across every rim", () => {
  assert.equal(isBasketOpen(false, -1.04), false);
  assert.equal(isBasketOpen(false, -1.08), true);
  assert.equal(isBasketOpen(true, -1.01), true);
  assert.equal(isBasketOpen(true, -0.87), false);
  for (const width of [180, 230, 420]) {
    const height = width * .68;
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const cursor = basketPointer();
      cursor.reset(0);
      assert(cursor.move(x * (width + 10), y * (height + 10), width, height, 220));
      assert.deepEqual([cursor.x, cursor.y], [x, y]);
      assert(cursor.move(-x * 4, -y * 4, width, height, 230));
      assert(Math.abs(cursor.x) < 1 && Math.abs(cursor.y) < 1);
      assert(cursor.move(x * 30, y * 30, width, height, 240));
      assert(cursor.move(x * 20, y * 20, width, height, 480));
      assert(!cursor.move(x * 60, y * 60, width, height, 490));
    }
  }
});

test("basket motion tracks a held item in both axes without inheriting entry overshoot", () => {
  const cursor = basketPointer();
  cursor.reset(0);
  assert(cursor.move(0, 440, 200, 125, 10));
  assert.equal(cursor.y, 1);
  assert(cursor.move(80, -100, 200, 125, 60));
  assert.equal(cursor.x, 0.4);
  assert(Math.abs(cursor.y - 0.2) < 1e-6);
  cursor.transfer();
  assert(cursor.move(-100, 50, 250, 150, 100));
  assert.equal(cursor.x, 0);
  assert(cursor.y > 0.5);
  cursor.reset(200);
  assert.deepEqual([cursor.x, cursor.y], [0, 0]);
});

test("holding a product opens the basket earlier and stowing keeps it open", () => {
  for (const pitch of [.55, .16, 0, -.16, -.35, -.61, -.9, -1.06]) {
    const trigger = carryThreshold(pitch);
    assert.equal(isBasketOpen(false, pitch, trigger), false);
    assert.equal(isBasketOpen(false, pitch - 46 * .0045, trigger), true);
    assert.equal(isBasketOpen(true, trigger + .08, trigger), true);
    assert.equal(isBasketOpen(true, trigger + .2, trigger), false);
  }
  assert.equal(isBasketOpen(false, -.56),false);
});

test("looking at the ceiling cannot arm the basket above the highest shelf", () => {
  const peak = carryThreshold(1.15);
  assert.equal(peak, carryThreshold(0.55));
  assert.equal(isBasketOpen(false, 1.15 - 55 * .0045, peak), false);
  assert.equal(isBasketOpen(false, 0.55 - 46 * .0045, peak), true);
});

test("hand, rim and basket transfers stay clear in all sixteen slots", (t) => {
  const previous = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false });
  t.after(() => {
    if (previous) globalThis.matchMedia = previous;
    else delete globalThis.matchMedia;
  });
  const shapes = [
    [new T.SphereGeometry(0.072, 12, 12), 0.34, -1.32],
    [new T.BoxGeometry(0.18, 0.31, 0.15, 3, 3, 3), 0.233, -1.32],
    [new T.BoxGeometry(0.218, 0.06, 0.322, 3, 3, 3), 0.167, 0.14],
  ];
  const grip = new T.Quaternion().setFromEuler(new T.Euler(0.12, -0.21, 0.06));
  const xy = new T.Vector3(),
    local = new T.Matrix4(),
    projection = new T.Matrix4();
  for (const aspect of [1.6, 0.5625, 2.15]) {
    const camera = new T.PerspectiveCamera(52, aspect, 0.025, 72),
      hands = new T.PerspectiveCamera(55, aspect, 0.012, 3);
    const basket = new T.Group(),
      world = new T.Scene(),
      held = new T.Group(),
      pos = new T.Vector3(0, 1.602, 0);
    const motion = makeMotion({
      camera,
      hands,
      basket,
      world,
      held,
      compact: true,
    });
    for (const [shape, scale, tilt] of shapes) {
      const m = new T.Mesh(shape),
        verts = shape.attributes.position;
      for (let i = 0; i < 16; i++) {
        motion.reset(false);
        world.add(m);
        m.position.set(0, 1.04, -1.7);
        m.scale.setScalar(1);
        m.quaternion.identity();
        let now = 0;
        function tick(pitch, n) {
          for (let frame = 0; frame < n; frame++) {
            const { down } = motion.update(
              0.016,
              (now += 16),
              pos,
              pitch,
              0,
              0,
              0.03,
              1,
            );
            assert.equal(down, pitch === -0.62);
            m.updateWorldMatrix(true, true);
            basket.updateWorldMatrix(true, true);
            local.copy(basket.matrixWorld).invert().multiply(m.matrixWorld);
            projection.multiplyMatrices(hands.projectionMatrix, m.matrixWorld);
            for (let j = 0; j < verts.count; j++) {
              xy.fromBufferAttribute(verts, j).applyMatrix4(local);
              const x = Math.abs(xy.x),
                z = Math.abs(xy.z);
              if (xy.y > 0 && xy.y < 0.188) {
                assert.ok(
                  !(z < 0.156 && x >= 0.201 && x < 0.222),
                  "basket side",
                );
                assert.ok(!(z > 0.137 && z < 0.16 && x < 0.222), "basket end");
              }
              assert.ok(
                !(
                  xy.y > 0.265 &&
                  xy.y < 0.297 &&
                  xy.z > -0.142 &&
                  xy.z < -0.114 &&
                  x < 0.222
                ),
                "handle",
              );
              xy.fromBufferAttribute(verts, j).applyMatrix4(projection);
              assert.ok(
                Math.abs(xy.x) < 1 && Math.abs(xy.y) < 1,
                "visible product",
              );
            }
          }
        }
        motion.update(0.016, 0, pos, -0.28, 0, 0, 0, 0);
        motion.transfer(m, held, new T.Vector3(), grip, "pick");
        tick(-0.28, 16);
        tick(-0.62, i % 2 ? 1 : 21);
        const point = new T.Vector3(
          ((i % 4) - 1.5) * 0.094,
          0.153,
          (Math.floor(i / 4) - 1.5) * 0.068,
        );
        const spin = new T.Quaternion().setFromEuler(new T.Euler(tilt, 0, 0));
        motion.transfer(m, basket, point, spin, "drop", scale);
        tick(-0.62, 22);
        assert.ok(m.position.equals(point));
        motion.transfer(m, held, new T.Vector3(), grip, "pick");
        tick(-0.62, 22);
        tick(-0.28, 22);
      }
      m.removeFromParent();
    }
  }
});

import { makeRunPrompts } from "./game/errand.js";
import { greetings, butcherLines } from "./game/reactions.js";

test("the approach hint retires on first pickup until a fresh run", () => {
  const prompts = makeRunPrompts();
  assert.equal(prompts.approach, "Walk up to a display");
  prompts.pickedUp();
  assert.equal(prompts.approach, "");
  assert.equal(makeRunPrompts().approach, "Walk up to a display");
});

test("Leon greets on eye contact, Joy greets on entering a lane, neither interrupts or repeats", () => {
  for (const k of [0, 1]) {
    const prompts = makeRunPrompts(() => k * 0.9);
    const butcher = { x: 6.3, z: -0.805 },
      pos = { x: 6.3, y: 1.602, z: 3.3 };
    const greet = (now, yaw = 0, pitch = 0, lane = null, busy = false) =>
      prompts.greet(now, pos, yaw, pitch, lane, butcher, busy);
    assert.equal(greet(0), undefined);
    pos.z = 2;
    assert.equal(greet(30, Math.PI), undefined);
    assert.equal(greet(45, 0, -0.8), undefined);
    assert.equal(greet(60, 0, 0, null, true), undefined);
    const hello = greet(90);
    assert.equal(hello.name, "Leon");
    assert.ok(butcherLines.includes(hello.text));
    assert.equal(prompts.order(91), undefined);
    assert.equal(greet(120, Math.PI, 0, {}), undefined);
    assert.equal(greet(4700), undefined);
    assert.deepEqual(greet(5100, Math.PI, 0, {}), {
      speaker: 1,
      voice: 10 + k,
      text: greetings[1 + k],
      name: "Joy",
    });
    assert.equal(greet(9800, Math.PI, 0, {}), undefined);
  }
});

test("Leon rotates one greeting per encounter or new cut after a cancellation", () => {
  const prompts = makeRunPrompts();
  const butcher = { x: 6.3, z: -0.805 },
    pos = { x: 6.3, y: 1.602, z: 2 };
  const greet = (now) => prompts.greet(now, pos, 0, 0, null, butcher, false);
  const a = greet(20);
  assert.equal(prompts.order(35), undefined);
  prompts.cancelCut();
  assert.equal(greet(4600), undefined);
  const b = prompts.order(4900);
  assert.notEqual(a.text, b.text);
  assert.equal(prompts.order(5200), undefined);
  pos.z = 4.5;
  assert.equal(greet(6000), undefined);
  pos.z = 2;
  const c = greet(9500);
  assert.notEqual(b.voice, c.voice);
  assert.equal(prompts.butcherLine, c.text);
});

import { makeCoolerDoor } from "./game/cooler-door.js";
import { counters, review } from "./game/market-data.js";

test("freezer and beer glass slide apart, reverse and reset inside each case", () => {
  const world = new T.Scene(),
    cube = new T.BoxGeometry();
  function group(x, y, z, parent) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function box(x, y, z, w, h, d, material, parent) {
    const m = new T.Mesh(cube, material);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  for (const kind of ["frozen", "beer"]) {
    const station = counters.find((s) => s.kind === kind);
    const frost = new T.MeshBasicMaterial();
    const door = makeCoolerDoor({ station, world, group, box, frost });
    const frame = world.children.at(-1),
      panes = frame.children.filter((m) => m.material === frost);
    assert.equal(panes.length, 2);
    const check = () => {
      for (const m of panes) {
        assert.equal(m.position.y, 1.266);
        assert.ok(
          Math.abs(Math.abs(m.position.x) + m.scale.x / 2 - station.width / 2) <
            0.00001,
        );
      }
    };
    check();
    door.update(0.14, true);
    check();
    const offset = panes[1].position.x;
    assert.ok(offset > station.width / 4);
    assert.equal(door.clear, false);
    door.update(0.07, false);
    assert.ok(panes[1].position.x < offset);
    door.update(0.29, true);
    assert.equal(door.clear, true);
    check();
    assert.ok(panes[1].scale.x < 0.1);
    door.reset();
    check();
    assert.equal(door.clear, false);
    assert.equal(panes[1].position.x, station.width / 4);
  }
  const clean = review([], [], 10);
  assert.equal(
    clean.score - review([], [], 10, { open: true, beerOpen: true }).score,
    30,
  );
});
