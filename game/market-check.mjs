import {silentBrowser} from "./silent-browser.mjs";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";
import { butcherLines, greetings } from "./reactions.js";
import { goods, counters, lanes, basketPoints, productName } from "./market-data.js";
const browser = await silentBrowser({
  channel: "chrome",
  args:
    process.platform === "darwin"
      ? ["--use-angle=metal", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1152, height: 720 } });
const errors = [];
p.on("pageerror", (err) => {
  errors.push(err.message);
  console.error(err.message);
});
p.setDefaultTimeout(5800);
const wait = (t) => p.waitForTimeout(t);
const key = (k) => p.keyboard.press(k);
const snap = async (n) => {
  if (process.env.REVIEW_DIR) {
    await wait(340);
    await p.screenshot({ path: process.env.REVIEW_DIR + "/" + n + ".png" });
  }
};
const move = async (x, y) =>
  p.evaluate(
    ([movementX, movementY]) =>
      dispatchEvent(new MouseEvent("mousemove", { movementX, movementY })),
    [x, y],
  );
const at = async (x, z, rot = 0, pitch = -0.165) => {
  // Exit basket mode before positioning the camera at a new shelf.
  // An eye-level shelf can still fall within the last carry threshold.
  if ((await state()).down) await key("ArrowUp");
  await p.evaluate(
    (args) => window.inspectMarket.at(...args),
    [x, z, rot, pitch],
  );
  await wait(190);
};
const see = (txt) =>
  p.waitForFunction(
    (t) => document.querySelector("#prompt").textContent.includes(t),
    txt,
  );
const state = () => p.evaluate(() => window.inspectMarket.state);
const openLane = () => p.evaluate(() => window.inspectMarket.openLane);
async function checkout() {
  const lane = await openLane();
  assert.deepEqual(lane, lanes[lane.number - 1]);
  await at(lane.x, lane.z - 1.63, Math.PI);
  await see("Check out · Lane 0" + lane.number);
  return lane;
}
let stock;
function facing(q) {
  const s = counters[q.station];
  const metric = ({ xyz: [x, y, z] }) => {
    const dx = x - s.x,
      dz = z - s.z;
    return (
      Math.abs(Math.cos(s.angle) * dx - Math.sin(s.angle) * dz - q.u) +
      Math.abs(y - 1.54) * 0.6 -
      2 * (Math.sin(s.angle) * dx + Math.cos(s.angle) * dz)
    );
  };
  return stock
    .filter((item) => item.name === q.name)
    .sort((a, b) => metric(a) - metric(b))[0];
}
const visit = async (q, unit = facing(q)) => {
  const s = counters[q.station];
  const [x, z] = s.at(q.u,q.kind==="fish"?1.46:2.1);
  const [u, h, v] = unit.xyz;
  await at(
    x,
    z,
    Math.atan2(x - u, z - v),
    Math.atan2(h - 1.602, Math.hypot(u - x, v - z)),
  );
};
async function pick(q) {
  await visit(q);
  if (
    q.kind === "frozen" &&
    (await p.textContent("#prompt")).includes("Open freezer")
  ) {
    await key("e");
    await see("Open freezer");
    await key("r");
    await key("e");
    await wait(360);
  }
  await see(productName(q));
  await key("e");
  if (q.kind === "meat") {
    await p.waitForSelector("#dialog.conversation:visible");
    assert.ok(butcherLines.includes(await p.textContent("#chatter")));
    assert.doesNotMatch(await p.textContent("#context"), /Leon/);
    await snap("butcher");
    await key("2");
    assert.equal((await state()).mode, "play");
    await see(productName(q));
    await key("e");
    await p.waitForSelector("#dialog.conversation:visible");
    await key("1");
    await snap("wrapped");
  }
  await see("Look down");
  await move(0, 520);
  await see("Put " + productName(q));
  await key("e");
  await wait(280);
}
try {
  await p.goto(pathToFileURL("dist/test-market.html").href);
  await p.click("#start");
  await p.click("#start");
  await p.waitForSelector("#hud:visible");
  const assertCaptured = () => p.waitForFunction(
    () => document.pointerLockElement === document.querySelector("#shop"),
  );
  await assertCaptured();
  await p.evaluate(() => {
    window.lostCapture = 0;
    document.addEventListener("pointerlockchange", () => {
      if (!document.pointerLockElement) window.lostCapture++;
    });
  });
  stock = await p.evaluate(() => window.inspectMarket.stock);
  console.log(stock.length, "pieces of stock");
  const bread=goods.find(q=>q.name==="Italian");
  const adjacent=stock.filter(u=>u.name===bread.name).sort((a,b)=>b.xyz[2]-a.xyz[2]).slice(0,2);
  assert.notEqual(adjacent[0].id,adjacent[1].id);
  for(const [j,item] of adjacent.entries()){
    await visit(bread,item);
    assert.equal((await state()).focus,item.id);
    assert.equal((await state()).highlighted,item.id);
    await snap("loaf"+j);
    await key("e");await wait(330);
    assert.deepEqual((await state()).away,[item.id]);
    assert.equal((await state()).highlighted,undefined);
    await snap("loafPick"+j);
    await key("e");await wait(360);
    assert.deepEqual((await state()).away,[]);
    assert.equal((await state()).highlighted,item.id);
  }
  if(process.env.EXTRAS){
    for(const name of ["Eggs","Greek yogurt","Sunflowers","Cedar candle","Lager","Salmon","Trout","Cod"]){
      const q=goods.find(q=>q.name===name);
      await visit(q);
      if(q.kind==="beer"){
        await see("Open cooler");
        await key("e");await see("Open cooler");
        await key("r");await wait(430);
      }
      await see(name);
      assert.equal((await state()).highlighted,facing(q).id);
      await snap("item-"+name.replaceAll(" ","-"));
      await pick(q);
      if(q.kind==="beer"){
        await visit(q);await key("r");await wait(460);await see("Open cooler");
      }
    }
    await snap("extraBasket");
    await checkout();
    await see("Check out");await key("e");await key("1");
    assert.match(await p.textContent("#dialog"),/ID checked/);await snap("extraID");
    await key("1");await p.waitForSelector("#finish:visible",{timeout:18000});
    await snap("extraScore");
    console.log("Verified checkout with beer, gifts, chilled goods and fish.");
    assert.deepEqual(errors,[]);
  }else{
  await snap("start");
  await key("f");
  await snap("phone");
  await assertCaptured();
  assert.ok(await p.isHidden("#menuPointer"));
  const steak = p.locator('[data-topic="Steak"]');
  assert.match(await steak.textContent(), /−25 pts/);
  const number = await steak.getAttribute("data-shortcut");
  await key("0");
  assert.equal((await state()).mode,"play");
  // Move to Back using relative deltas, then click the locked canvas.
  // The dialog must handle the click without turning or picking up stock.
  const before = await state();
  await key("f");
  await wait(340);
  const delta = await p.evaluate(() => {
    const panel = document.querySelector("#dialog section").getBoundingClientRect();
    const back = document.querySelector("#yes").getBoundingClientRect();
    return [back.x - panel.x + (back.width - panel.width) / 2,
      back.y - panel.y + (back.height - panel.height) / 2].map(Math.round);
  });
  await move(...delta);
  await p.waitForSelector("#yes.aimed");
  await snap("menuPointer");
  await p.mouse.down();
  await p.mouse.up();
  const after = await state();
  assert.equal(after.mode, "play");
  assert.equal(after.yaw, before.yaw);
  assert.equal(after.pitch, before.pitch);
  assert.deepEqual(after.away, before.away);
  assert.ok(await p.isHidden("#menuPointer"));
  await key("f");
  await key("Numpad" + number);
  assert.match(await p.textContent("#earned"), /−25 pts/);
  await p.waitForSelector("#message:visible");
  assert.equal((await state()).mode,"play");
  await snap("texting");
  await key("f");
  await snap("replies");
  assert.equal(await p.locator('[data-topic="Steak"]').count(),0);
  await key("f");
  await wait(320);
  const list = await p.evaluate(() =>
    JSON.parse(localStorage["grocery-runner:market:2history"]).at(-1),
  );
  const order = list.map((i) => goods.find((q) => q.name === i.name));
  console.log(order.map((q) => q.name).join(" · "));
  for (const s of counters) {
    await at(...s.at(0,s.kind==="fish"?1.84:2.53), s.angle, s.kind==="fish"?-.361:-0.155);
    await snap("display" + s.id);
  }
  for (const q of goods) {
    console.log("Checking", q.name);
    await visit(q);
    if (
      ["frozen","beer"].includes(q.kind) &&
      (await p.textContent("#prompt")).includes("Open ")
    ) {
      await key("r");
      await wait(380);
    }
    await see(productName(q));
    assert.equal((await state()).focus, facing(q).id);
  }
  for (const station of [6, 7])
    for (const side of [-1, 1]) {
      const items = stock.filter(
        (u) => u.station === station && u.side === side,
      );
      assert.equal(items.length, 180);
      const item = items[70],
        [x, h, z] = item.xyz;
      const dist = station === 7 && side === -1 ? 1.04 : 0.82;
      await at(
        x + dist * side,
        z,
        (side * Math.PI) / 2,
        Math.atan2(h - 1.602, dist),
      );
      assert.equal((await state()).focus, item.id);
      if (dist > 1) await snap("side");
      await key("e");
      await wait(290);
      assert.deepEqual((await state()).away, [item.id]);
      await see("Return");
      if (dist > 1) await snap("side-gap");
      await key("e");
      await wait(330);
      assert.deepEqual((await state()).away, []);
      assert.equal((await state()).focus, item.id);
    }
  const missed = await p.evaluate((facing) => {
    const { stock, ray } = window.inspectMarket;
    return stock.filter(({ id, xyz: [x, h, z], side, station }) => {
      const dx = side || (facing[station]===2?0:facing[station]),
        dz = dx ? 0 : facing[station]===2?-1:1;
      for (const d of [1.73, 1.24, 2.1, 1.03, 1.5, 0.84, 2.44, 2.64]) {
        for (const y of [1.602, 1.21]) {
          for (const offset of [0, 0.038, -0.023]) {
            for (const w of [0, 0.29, -0.29, 0.57, -0.57, 0.96, -0.96, 1.24, -1.24, 1.52, -1.52]) {
              if (ray(id, x + d * dx + w * dz, y, z + d * dz + w * dx, offset))
                return false;
            }
          }
        }
      }
      return true;
    });
  },counters.map(s=>s.angle===Math.PI?2:Math.round(Math.sin(s.angle))));
  console.log(
    "Individual ray checks",
    stock.length - missed.length,
    "of",
    stock.length,
    missed.slice(0, 4),
  );
  assert.equal(missed.length, 0);
  const peas = counters[5].products[0];
  await visit(peas);
  const first = (await state()).focus;
  assert.equal(stock[first].name, peas.name);
  const neighbour = stock.find(
    (u) =>
      u.name === peas.name &&
      u.id !== first &&
      u.xyz[1] === stock[first].xyz[1],
  );
  await visit(peas, neighbour);
  assert.equal((await state()).focus, neighbour.id);
  await snap("box");
  await key("e");
  await wait(320);
  await snap("lifted");
  assert.deepEqual((await state()).away, [neighbour.id]);
  await key("e");
  await wait(330);
  assert.deepEqual((await state()).away, []);
  assert.equal((await state()).focus, neighbour.id);
  // Stow two identical boxes, then return them in order of selection.
  for (const item of [stock[first], neighbour]) {
    await visit(peas, item);
    await key("e");
    await move(0, 520);
    await see("Put " + peas.name);
    await key("e");
    await wait(320);
  }
  for (const [j, item] of [stock[first], neighbour].entries()) {
    await move(-171 + j * 114, -98);
    await see("Take " + peas.name + " out");
    await key("e");
    await see("Put " + peas.name);
    await visit(peas, item);
    await key("e");
    await wait(360);
    assert.deepEqual((await state()).away, j ? [] : [neighbour.id]);
    assert.equal((await state()).focus, item.id);
    if (!j) {
      await move(0, 520);
      await wait(300);
    }
  }
  await visit(counters[9].products[0]);
  await key("r");
  await key("f");
  await key("0");
  await visit(counters[5].products[0]);
  await key("r");
  const balance = Number((await p.textContent("#earned strong")).replace("−","-").split(" ")[0]);
  for (let i = 0; i < order.length; i++) {
    await pick(order[i]);
    const expected = balance + basketPoints(order, order.slice(0, i + 1));
    assert.equal(
      Number((await p.textContent("#earned strong")).replace("−","-").split(" ")[0]),
      expected,
    );
  }
  await snap("basket");
  await assertCaptured();
  assert.equal(await p.locator("#tasks .done").count(), list.length);
  const firstLane = await checkout();
  await see("Check out");
  await key("e");
  await p.waitForSelector("#dialog.conversation:visible");
  assert.doesNotMatch(await p.textContent("#chatter"), /Joy/);
  assert.doesNotMatch(await p.textContent("#context"), /Joy/);
  await snap("joy");
  await key("1");
  assert.match(await p.textContent("#desc"), /Reusable bag/);
  await key("2");
  assert.match(await p.textContent("#heading"), /Need a bag/);
  await key("2");
  assert.match(await p.textContent("#desc"), /Paper bag/);
  await snap("payment");
  await assertCaptured();
  assert.equal(await p.evaluate(() => window.lostCapture), 0);
  assert.match(await p.textContent("#yes"),/Pay/);
  await key("1");
  await p.waitForSelector("#unpack:visible");
  await wait(660);
  await snap("unpack");
  await wait(1040);
  await snap("counter");
  await p.waitForSelector("#finish:visible",{timeout:18000});
  await snap("paid");
  assert.equal(await p.evaluate(() => !!document.pointerLockElement), false);
  assert.match(await p.textContent("#verdict"), /points/);
  assert.match(
    await p.textContent("#receipt"),
    /Texts.*25.*Freezer.*15.*Paper bag.*1/,
  );
  await p.click("#summary .records");
  await p.waitForSelector("#rankings .scores div");
  await snap("scores");
  await key("Escape");
  const firstCrowd = await p.evaluate(() => window.inspectMarket.shoppers);
  await p.click("#again");
  await p.waitForSelector("#difficulty:visible");
  await p.click("#start");
  await p.click("#start");
  await p.waitForSelector("#hud:visible");
  const nextCrowd = await p.evaluate(() => window.inspectMarket.shoppers);
  assert.equal(new Set(nextCrowd.map((p) => p.route.join())).size, 3);
  assert.notEqual(firstCrowd[0].line, nextCrowd[0].line);
  const full = [
    ...goods.filter((g) => g.kind === "bread"),
    ...goods.filter((g) => g.kind === "fruit").slice(0,6),
    ...goods.filter((g) => g.kind === "can").slice(0, 6),
    goods.find((g) => g.kind === "box"),
  ];
  for (const q of full) await pick(q);
  await snap("full");
  let last = [0, 0];
  for (let i = 0; i < 16; i++) {
    const xy = [
      Math.round(((i % 4) - 1.5) * 114),
      Math.round(24 + (Math.floor(i / 4) - 1.5) * 81),
    ];
    await move(xy[0] - last[0], xy[1] - last[1]);
    last = xy;
    await see("Take " + full[i].name + " out");
  }
  await wait(250);
  await snap("hover");
  await see("Take ");
  await key("e");
  await see("Put ");
  assert.match(await p.textContent("#earned"), /15 in basket/);
  // A pickup keeps the visible dot on the same spot in the moving basket.
  const exit = async () => {
    await p.waitForFunction(() => !window.inspectMarket.state.down);
    assert.equal((await state()).mode, "play");
  };
  const pointer = () => p.locator("#cross.inBasket").evaluate(el => {
    const {x, y, width, height} = el.getBoundingClientRect();
    return {x:x + width / 2, y:y + height / 2};
  });
  await wait(340);
  const heldDot = await pointer();
  await snap("heldCorner");
  await move(-90, -80);
  await wait(150);
  const moved = await pointer();
  assert.ok(moved.x < heldDot.x - 70 && moved.y < heldDot.y - 60);
  await snap("heldMoved");
  await move(35, 40);
  await wait(100);
  const back = await pointer();
  assert.ok(back.x > moved.x + 25 && back.y > moved.y + 30);
  await move(0, -390);
  await exit();
  await see("Look down");
  await move(0, -900);
  await wait(100);
  await move(0, 55);
  await wait(140);
  assert.ok((await state()).pitch > 0.8);
  assert.equal((await state()).down, false);
  await move(0, 375);
  await see("Put ");
  await key("e");
  await wait(350);
  assert.match(await p.textContent("#earned"), /16 in basket/);
  // The prompt can still show the previous frame after a synchronous
  // rim exit. Wait for the basket itself before sending the next input.
  async function reopen() {
    await move(0, 520);
    await p.waitForFunction(() => window.inspectMarket.state.down);
    await see("Move past the rim");
  }
  for (const [x, y] of [[-240, 0], [240, 0], [0, -165], [0, 165]]) {
    await wait(220);
    await move(x, y);
    await wait(60);
    assert.ok((await state()).down);
    await move(Math.sign(x) * 90, Math.sign(y) * 90);
    await exit();
    await reopen();
  }
  await key("ArrowUp");
  await exit();
  await reopen();
  await key("Escape");
  await p.waitForSelector("#dialog:visible");
  await p.click("#yes");
  await exit();
  assert.match(await p.textContent("#earned"), /16 in basket/);
  const assigned = await openLane();
  assert.notEqual(assigned.number, firstLane.number);
  for (const l of lanes) {
    if (l.number === assigned.number) continue;
    await at(l.x, l.z-1.75, Math.PI);
    await see("Lane 0" + l.number + " closed · Use lane 0" + assigned.number);
    await key("e");
    assert.equal((await state()).mode, "play");
    assert.deepEqual(await openLane(), assigned);
    await snap("closed-" + l.number);
  }
  await checkout();
  await key("e");
  await key("1");
  await key("1");
  await wait(760);
  await snap("tote");
  await key("1");
  await p.waitForSelector("#finish:visible",{timeout:18000});
  await snap("miss");
  assert.equal(await p.textContent("#verdict"), "Game over");
  const voices = await p.evaluate(() => [...window.spoken,...window.clipStarts]);
  assert.ok(voices.some((s) => butcherLines.includes(s)));
  assert.ok(voices.some((s) => greetings.slice(1).includes(s)));
  console.log("Speech cues", voices);
  assert.deepEqual(errors, []);
  console.log(
    "Verified all products, 4 lanes, paid hint, door, scoring, replays, 16-slot basket and both verdicts.",
  );
  }
} catch (e) {
  console.log(
    await p.textContent("#prompt"),
    await p.evaluate(() => window.inspectMarket?.state),
  );
  await snap("error");
  throw e;
} finally {
  await browser.close();
}
