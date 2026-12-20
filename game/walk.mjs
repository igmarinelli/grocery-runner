import {silentBrowser} from "./silent-browser.mjs";
import { pathToFileURL } from "node:url";
import { entry, goods, counters } from "./market-data.js";
import { directions } from "./paths.js";
import assert from "node:assert/strict";
// The audit build exposes the camera pose for feedback. All movement and
// shopping below use keyboard, mouse and the same controls as the player.
const browser = await silentBrowser({
  channel: "chrome",
  args:
    process.platform === "darwin"
      ? ["--use-angle=metal", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(10000);
try {
  await page.goto(
    process.env.MARKET_URL || pathToFileURL("dist/test-market.html").href,
  );
  await page.click("#start");
  await page.click("#start");
  await page.waitForSelector("#hud");
  const list = await page.evaluate(() =>
    JSON.parse(localStorage["grocery-runner:market:2history"]).at(-1),
  );
  const stock = await page.evaluate(() => window.inspectMarket.stock);
  const targets = list.map((l) => goods.find((p) => p.name === l.name));
  let freezer = false;
  const press = (k) => page.keyboard.press(k);
  const wait = (t) => page.waitForTimeout(t);
  const see = (s) =>
    page.waitForFunction(
      (t) => document.querySelector("#prompt").textContent.includes(t),
      s,
      { timeout: 2200 },
    );
  const state = () => page.evaluate(() => window.inspectMarket.state);
  const look = async (yaw, pitch) => {
    const a = await state();
    await page.evaluate(
      ([movementX, movementY]) =>
        dispatchEvent(new MouseEvent("mousemove", { movementX, movementY })),
      [
        Math.round((a.yaw - yaw) / 0.0023),
        Math.round((a.pitch - pitch) / 0.0023),
      ],
    );
    await wait(60);
  };
  async function walkTo(to) {
    const { x, z } = await state();
    const r = directions([x, z])(to);
    for (const [u, v] of r.path) {
      await page.evaluate(
        async ([u, v]) => {
          const tick = () => new Promise(requestAnimationFrame);
          const held = new Set();
          function key(code, on) {
            if (on === held.has(code)) return;
            dispatchEvent(
              new KeyboardEvent(on ? "keydown" : "keyup", { code }),
            );
            if (on) held.add(code);
            else held.delete(code);
          }
          const start = performance.now();
          try {
            while (performance.now() - start < 18000) {
              const { x, z, yaw, pitch } = window.inspectMarket.state;
              const d = Math.hypot(u - x, v - z);
              if (d < 0.087) return;
              const goal = Math.atan2(x - u, z - v);
              dispatchEvent(
                new MouseEvent("mousemove", {
                  movementX: Math.round((yaw - goal) / 0.0023),
                  movementY: Math.round((pitch + 0.09) / 0.0023),
                }),
              );
              key("ShiftLeft", d > 1.1);
              key("KeyW", true);
              await tick();
            }
            throw Error("Route blocked on approach to " + u + ", " + v);
          } finally {
            key("KeyW", false);
            key("ShiftLeft", false);
          }
        },
        [u, v],
      );
      await wait(95);
    }
  }
  const stamp = async (name) => {
    if (process.env.REVIEW_DIR)
      await page.screenshot({
        path: process.env.REVIEW_DIR + "/" + name + ".png",
      });
  };
  const order = [];
  while (targets.length) {
    const { x, z } = await state();
    const route = directions([x, z]);
    const stop = (p) => counters[p.station].at(p.u, p.kind==="fish"?1.48:2.1);
    targets.sort((a, b) => route(stop(a)).distance - route(stop(b)).distance);
    const p = targets.shift();
    console.log("Approaching", p.name);
    await walkTo(stop(p));
    const pose = await state();
    const metric = ([x, h, z]) =>
      Math.hypot(pose.x - x, pose.z - z) + Math.abs(1.55 - h) * 0.75;
    const [u, h, v] = stock
      .filter((q) => q.name === p.name)
      .sort((a, b) => metric(a.xyz) - metric(b.xyz))[0].xyz;
    await look(
      Math.atan2(pose.x - u, pose.z - v),
      Math.atan2(h - 1.602, Math.hypot(u - pose.x, v - pose.z)),
    );
    if (p.kind === "frozen" && !freezer) {
      await press("r");
      freezer = true;
      await wait(400);
    }
    await see(p.name);
    await press("e");
    if (p.kind === "meat") await page.click("#yes");
    await see("Look down");
    await look(counters[p.station].angle, -1.19);
    await see("Put " + p.name);
    await press("e");
    await wait(280);
    order.push(p.name);
    if (!targets.length) await stamp("walk-basket");
    await page.evaluate(() =>
      dispatchEvent(
        new MouseEvent("mousemove", { movementX: 0, movementY: -420 }),
      ),
    );
    await wait(200);
    if (freezer && targets.every((q) => q.kind !== "frozen")) {
      await press("r");
      freezer = false;
    }
  }
  const lane = await page.evaluate(() => window.inspectMarket.openLane);
  await walkTo([lane.x, lane.z - 1.82]);
  await look(Math.PI, -0.09);
  await see("Check out");
  await press("e");
  await page.click("#yes");
  await page.click("#yes");
  await page.waitForSelector("#finish");
  await wait(330);
  await stamp("walk-win");
  if (process.env.MARKET_URL) {
    await page.waitForFunction(() =>
      document
        .querySelector("#summary .records")
        .textContent.includes("Public"),
    );
    await page.click("#summary .records");
    await page.waitForFunction(() =>
      document.querySelector("#rankings small").textContent.includes("Public"),
    );
    await wait(340);
    await stamp("public");
    const nick = await page.textContent(".scores .mine span:nth-child(2)");
    const other = await browser.newPage();
    await other.goto(process.env.MARKET_URL);
    await other.click("#title .records");
    await other.click('#rankings button[value="' + list.length + '"]');
    await other.waitForFunction(
      (n) => document.querySelector(".scores").textContent.includes(n),
      nick,
    );
    console.log("Public comparison verified", nick, list.length);
    await other.close();
  }
  assert.match(await page.textContent("#verdict"), /points/);
  assert.doesNotMatch(await page.textContent("#receipt"), /Freezer/);
  assert.deepEqual(errors, []);
  console.log(order.join(" → "), await page.textContent("#receipt strong"));
} catch (e) {
  console.log(
    await page.textContent("#prompt"),
    await page.evaluate(() => window.inspectMarket?.state),
  );
  if (process.env.REVIEW_DIR)
    await page.screenshot({ path: process.env.REVIEW_DIR + "/walk-error.png" });
  throw e;
} finally {
  await browser.close();
}
