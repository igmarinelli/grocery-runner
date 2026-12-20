import test from "node:test";
import assert from "node:assert/strict";
import { directionsFor, canAskSunny } from "./game/tips.js";
import { goods, review } from "./game/market-data.js";
import { shoppingPoints, settlement } from "./game/point-feed.js";

test("the clerk can locate every list item without disclosing a hidden preference", () => {
  const hints = new Map();
  for (const p of goods) {
    if (["flowers", "candle", "beer", "wine"].includes(p.kind)) continue;
    const message = directionsFor(p);
    assert.doesNotMatch(message, /undefined|^Look for the /);
    if (!p.hint) continue;
    if (hints.has(p.family)) assert.equal(message, hints.get(p.family));
    hints.set(p.family, message);
    assert.ok(!message.includes(p.name));
  }
  const clue = name => directionsFor(goods.find(p => p.name === name));
  assert.match(clue("Strawberries"), /Chilled.*cut cauliflower.*orange juice/);
  assert.match(clue("Greek yogurt"), /Dairy.*regular yogurt and butter/);
  assert.match(clue("Yogurt"), /Dairy.*cheddar and Greek yogurt/);
  assert.match(clue("Cut broccoli"), /produce.*eggs.*cauliflower/);
  assert.match(clue("Cut cauliflower"), /produce.*broccoli.*strawberries/);
  assert.match(clue("Frozen berries"), /glass doors/i);
  assert.match(clue("Cereal"), /Aisle 03.*Pantry/);
  assert.match(clue("Grapefruit water"), /Aisle 07.*Sparkling water/);
});

test("a single tip stacks with texts and is deducted once before the till", () => {
  const cheese = goods.find(p => p.name === "Swiss cheese");
  const order = [cheese];
  const tip = cheese.family;
  assert.equal(shoppingPoints(0, [], tip), -25);
  assert.equal(shoppingPoints(25, order, tip), -5);
  const r = review(order,order,50,{asks:["Cheese"],tip});
  assert.equal(r.win,true);
  assert.equal(r.score,review(order,order,50).score-30);
  assert.deepEqual(r.deductions,[["Clerk tip",25],["Texts",5]]);
  assert.deepEqual(settlement(r), {paid:[["Time bonus",r.bonus]], home:[]});
});

test("Sunny must be nearby, in view, and on this side of the aisle", () => {
  const here = {x: 12.5,y:1.602,z:20};
  const clerk = {x:11,z:20};
  assert.ok(canAskSunny(here,clerk,Math.PI/2,0));
  assert.ok(!canAskSunny(here,clerk,-Math.PI/2,0));
  assert.ok(!canAskSunny(here,clerk,Math.PI/2,-1.2));
  assert.ok(!canAskSunny(here,{x:11,z:17},Math.PI/2,0));
  assert.ok(!canAskSunny({x:8.29,y:1.6,z:20},{x:10.71,z:20},-Math.PI/2,0));
});
