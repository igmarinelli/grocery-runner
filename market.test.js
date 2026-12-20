import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeList,
  counters,
  goods,
  entry,
  lanes,
  free,
  review,
  label,
} from "./game/market-data.js";
import { clear, directions, hints } from "./game/paths.js";
test("controlled lists vary in size, department, family and variant", () => {
  let seed = 12345678,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let h = [],
    seen = new Set();
  for (let n = 0; n < 1500; n++) {
    const l = makeList(h, rand),
      prior = h.at(-1) || [];
    seen.add(l.length);
    const f = l.map((p) => p.family);
    assert.ok(f.length >= 8 && f.length <= 12 && f.length !== prior.length);
    assert.equal(new Set(f).size, l.length);
    assert.ok(
      f.filter((k) => prior.some((p) => k === p.family)).length <=
        Math.floor(0.7 * l.length),
    );
    for (const i of [2,3,5,6,7])
      assert.ok(l.some((p) => p.station === i));
    assert.ok(l.some(p=>p.kind==="fruit"));
    assert.ok(l.some(p=>[4,12].includes(p.station)));
    assert.ok(l.map(label).includes("Steak") && l.map(label).includes("Bread"));
    assert.equal(review(l, l, 56).win, true);
    h = [...h, l].slice(-4);
  }
  assert.equal(seen.size, 5);
});
test("receipt validates item choices only at home", () => {
  const l = makeList(),
    wrong = l.map((p) =>
      p.family === "Bread"
        ? goods.find((q) => q.family === p.family && q !== p)
        : p,
    );
  const a = review(l, l, 52),
    b = review(l, wrong, 52, { asks: 2, bag: false, open: true });
  assert.equal(b.items, a.items);
  assert.equal(a.score - b.score, 125 + 20 + 15 + 1);
  assert.equal(b.win, false);
  const corn = goods.filter((p) => p.family === "Corn");
  assert.ok(review([corn[0]], [corn[1]], 32).win);
});
test("all facings and 4 lanes have unobstructed approaches", () => {
  const stops = [
    entry,
    ...goods.map((p) => counters[p.station].at(p.u, 1.96)),
    ...lanes.map((l) => [l.x, l.z - 1.6]),
  ];
  for (const a of stops) {
    assert.ok(free(...a), a.join());
    const route = directions(a);
    for (const b of stops) {
      const { distance, path } = route(b);
      assert.ok(isFinite(distance));
      let p = a;
      for (const q of path) {
        assert.ok(clear(p, q));
        p = q;
      }
    }
  }
  for (const i of [1, 2, 3, 8])
    assert.equal(hints(entry, goods.slice(0, i)).length, Math.min(i, 3));
});
test("apple texts cost five, steak and bread ten each",()=>{
  const l = makeList();
  const score = asks => review(l,l,32,{asks}).score;
  assert.equal(score([])-score(["Apples"]),5);
  assert.equal(score([])-score(["Bread","Steak","Apples"]),25);
});
test("gifts and beer never appear on lists and gifts are neutral",()=>{
  for(let i=0;i<100;i++) assert.ok(makeList().every(p=>![8,9,10].includes(p.station)));
  const l=makeList();
  const g=goods.find(p=>p.kind==="flowers"),c=goods.find(p=>p.kind==="candle"),b=goods.find(p=>p.kind==="beer");
  const run=(...items)=>review(l,[...l,...items],36);
  assert.equal(run().score,run(g,c).score);
  assert.ok(run(g,c,b).win);
  assert.equal(run(b,b).win,false);
});
