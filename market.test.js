import { test } from "node:test";
import assert from "node:assert/strict";
import {
  basketPoints,
  makeList,
  counters,
  goods,
  entry,
  lanes,
  free,
  review,
  label,
} from "./game/market-data.js";
import { shoppingPoints } from "./game/point-feed.js";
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
    assert.ok(!(f.includes("Yogurt") && f.includes("Greek yogurt")));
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
    b = review(l, wrong, 52, { asks: ["Bread","Steak"], bag: false, open: true });
  assert.equal(b.items, a.items);
  assert.equal(a.score - b.score, 125 + 45 + 15 + 1);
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
test("each paid text costs the same during play and on the receipt", () => {
  const prices = { Steak: 25, Bread: 20, Apples: 15, Cheese: 5 };
  const list = Object.keys(prices).map(f => goods.find(p => p.family === f));
  const score = asks => review(list, list, 32, { asks }).score;
  for (const p of goods.filter(item => item.hint)) {
    assert.equal(shoppingPoints(0, [p]), -prices[p.family]);
    assert.equal(score([]) - score([p.family]), prices[p.family]);
  }
  assert.equal(score([]) - score(Object.keys(prices)), 65);
  assert.equal(shoppingPoints(0, list), -65);
});
test("gifts and beer never appear on lists and gifts only pay once per category at home",()=>{
  for(let i=0;i<100;i++) assert.ok(makeList().every(p=>![8,9,10].includes(p.station)));
  const l=makeList();
  const g=goods.find(p=>p.kind==="flowers"),c=goods.find(p=>p.kind==="candle"),b=goods.find(p=>p.kind==="beer");
  const run=(...items)=>review(l,[...l,...items],36);
  assert.equal(run().score,1150);
  assert.equal(run(g,c).score,1200);
  assert.equal(run(g,g,c,c).score,1200);
  assert.equal(run(g,c).items, run().items);
  assert.equal(run(b).score,run().score-40);
  assert.ok(run(g,c,b).win);
  assert.equal(run(b,b).win,true);
});

test("any cheese ticks the list but only the requested variety passes at home", () => {
  const cheese = goods.filter(p => p.family === "Cheese");
  assert.equal(cheese.length, 6);
  assert(cheese.some(p => p.name === "Swiss cheese"));
  const bread = goods.find(p=>p.family==="Bread");
  for (const want of cheese) {
    assert.equal(label(want), "Cheese");
    assert.ok(want.hint);
    const list=[want,bread];
    const exact=review(list,list,53);
    assert(!review(list,[bread],53).win);
    for(const choice of cheese) {
      const result = review(list,[choice,bread],53,{asks:["Cheese"]});
      assert.equal(result.win, want === choice);
      assert.equal(result.missed.length,0);
      assert.equal(exact.score-result.score,5+(want===choice?0:125));
      assert(!review(list,[choice],53).win);
    }
  }
});

test("only missing or incorrect requests fail checkout, even at zero points", () => {
  const product = name => goods.find(p => p.name === name);
  const list = ["Rye bread","Top sirloin","Fuji","Swiss cheese","2% milk","Cereal","Strawberries","Frozen peas"].map(product);
  const extra = ["Lager","Pilsner","Trash bags","Gouda","Sourdough","Ribeye","Pale ale","Oat milk"].map(product);
  const charges = {
    open:true, beerOpen:true, bag:false, wetCrossings:1,
    asks:["Bread","Steak","Cheese","Apples"], tip:"Strawberries",
  };
  const full = review(list,[...extra,...list],298,charges);
  assert.equal(full.win,true);
  assert.equal(full.score, Math.max(0,full.items+full.bonus-8*40-131));
  assert.equal(full.extra.length,extra.length);
  for (const p of list) {
    const rest = list.filter(q => q !== p);
    const missing = review(list,rest,43);
    assert.deepEqual(missing.missed,[p]);
    assert.equal(missing.win,false);
    for(const other of goods.filter(q=>q.family===p.family && q!==p)) {
      const wrong = review(list,[...rest,other],43);
      assert.equal(wrong.win,false);
      assert.deepEqual(wrong.wrong,[[other,p]]);
    }
  }
});

test("the two yogurts are adjacent in Dairy and only the named type counts", () => {
  const yogurts = goods.filter(p => /yogurt/i.test(p.name));
  assert.deepEqual(yogurts.map(label), ["Regular yogurt", "Greek yogurt"]);
  const [plain, greek] = yogurts;
  assert.equal(plain.station, greek.station);
  assert.equal(counters[greek.station].name, "Dairy");
  assert.equal(greek.i, plain.i + 1);
  assert.equal(review([plain], [greek], 60).win, false);
  assert.equal(review([greek], [plain], 60).win, false);
  assert.deepEqual(counters.find(s=>s.kind==="chiller").products.map(label),
    ["Eggs","Cut broccoli","Cut cauliflower","Strawberries","Orange juice"]);
});

test("only the first requested family is credited and the last removal reverses it", () => {
  const [steak, bread, beans, spare, beer, gift] =
    ["Ribeye","Sourdough","Black beans","Rye bread","Pilsner","Pink daisies"].map(n=>goods.find(p=>p.name===n));
  const order = [steak, bread, beans];
  const points = (...items) => basketPoints(order,items);
  assert.equal(points(beer,gift),0);
  assert.equal(points(steak),50);
  assert.equal(points(steak,spare),80);
  assert.equal(points(steak,spare,bread,beans,beer,gift),90);
  assert.equal(points(steak,bread,beans),90);
  assert.equal(points(steak,beans),60);
  assert.equal(review(order,order,30).score,1150);
});
