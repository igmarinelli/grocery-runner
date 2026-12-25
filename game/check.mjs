import {silentBrowser} from "./silent-browser.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await silentBrowser({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 720 } });
  const errors = [];
  p.setDefaultTimeout(16000);
  p.on("pageerror", (err) => errors.push(err.message));
  await p.addInitScript(() => {
    window.clips = [];
    for (const cls of [OscillatorNode, AudioBufferSourceNode]) {
      const start = cls.prototype.start;
      cls.prototype.start = function (...args) {
        window.clips.push(
          this instanceof OscillatorNode
            ? "tone"
            : this.loop
              ? "loop"
              : "effect",
        );
        return start.apply(this, args);
      };
    }
  });
  await p.goto(pathToFileURL("dist/Bakery-run.html").href);
  const snap = async (n) => {
    if (!process.env.REVIEW_DIR) return;
    await p.waitForTimeout(360);
    await p.screenshot({ path: process.env.REVIEW_DIR + "/" + n + ".png" });
  };
  const look = async (x, y) => {
    await p.evaluate(
      ([movementX, movementY]) =>
        dispatchEvent(new MouseEvent("mousemove", { movementX, movementY })),
      [x, y],
    );
  };
  const wait = async (txt) => {
    await p.waitForFunction(
      (t) => document.querySelector("#prompt").textContent.includes(t),
      txt,
    );
  };
  const press = (key) => p.keyboard.press(key);
  async function walk(until) {
    await p.keyboard.down("w");
    try {
      await wait(until);
    } finally {
      await p.keyboard.up("w");
    }
  }
  await p.waitForSelector("#start:enabled");
  await snap("title");
  await p.click("#start");
  await p.waitForSelector("#incoming:visible");
  assert.equal(await p.isVisible("#hud"), false);
  await p.waitForSelector("#start:enabled");
  await snap("intro");
  assert.deepEqual(
    await p.evaluate(() => [
      window.clips.filter((x) => x === "tone").length,
      window.clips.filter((x) => x === "loop").length,
    ]),
    [4, 0],
  );
  await p.click("#start");
  // Store ambience starts only after the player enters the aisle.
  await p.waitForFunction(() => window.clips.filter(x => x === "loop").length >= 3);
  await press("m");
  await p.waitForSelector("#muted:visible");
  await press("m");
  assert.equal(await p.isVisible("#muted"), false);
  await wait("Walk up");
  await snap("enter");
  await press("f");
  await press("1");
  await p.waitForSelector("#message");
  await walk("Aim");
  await look(110, 64);
  await wait("Pick up Sourdough");
  await snap("pick");
  const effects = () =>
    p.evaluate(() => window.clips.filter((x) => x === "effect").length);
  const beforePickup = await effects();
  await press("e");
  await wait("Return");
  await p.waitForTimeout(360);
  assert.equal(await p.textContent("#points"), "+25 pts");
  await snap("holding");
  const beforeDrop = await effects();
  assert.ok(beforeDrop - beforePickup >= 6, "pickup rustle");
  await look(0, 320);
  await wait("Put Sourdough in basket");
  await press("e");
  await wait("Take Sourdough");
  await p.waitForTimeout(430);
  assert.equal(await p.textContent("#item"), "✓ Bread");
  await snap("stowed");
  assert.ok((await effects()) - beforeDrop >= 2, "basket contact");
  await press("e");
  await wait("Put Sourdough in basket");
  await look(0, -320);
  await wait("Return");
  await press("e");
  await wait("Pick up Sourdough");
  assert.equal(await p.textContent("#points"), "");
  await press("e");
  await wait("Return");
  await press("b");
  await wait("Return");
  await look(0, 320);
  await wait("Put Sourdough in basket");
  await press("e");
  await wait("Take Sourdough");
  assert.equal(await p.textContent("#points"), "+25 pts");
  await look(760, -340);
  await p.waitForSelector("#guide:visible");
  await walk("Check out");
  await snap("checkout");
  await press("e");
  await snap("pay");
  await p.click("#yes");
  await p.waitForSelector("#finish");
  await snap("win");
  assert.match(await p.textContent("#verdict"), /points/);
  assert.match(await p.textContent("#receipt"), /Bread \+25/);
  assert.match(await p.textContent("#receipt"), /Text −20/);
  await p.click("#again");
  await wait("Walk up");
  await walk("Aim");
  await look(110, 64);
  await wait("Pick up Sourdough");
  assert.equal(await p.textContent("#points"), "");
  await press("e");
  await wait("Return");
  await press("b");
  await wait("Return");
  await look(0, 320);
  await wait("Put Sourdough in basket");
  await press("e");
  await wait("Take Sourdough");
  assert.equal(await p.textContent("#points"), "+25 pts");
  await look(760, -340);
  await p.waitForSelector("#guide:visible");
  await walk("Check out");
  await press("e");
  await p.click("#no");
  await p.waitForSelector("#finish");
  await snap("lose");
  assert.equal(await p.textContent("#verdict"), "Game over");
  assert.match(await p.textContent("#receipt"), /Bag −1/);
  assert.deepEqual(errors, []);
  console.log(
    "Verified opening, audio sources, list points, movement, phone, return, basket, checkout, both verdicts and penalties.",
  );
} finally {
  await browser.close();
}
