import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 720 } });
  const errors = [];
  p.setDefaultTimeout(16000);
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto(pathToFileURL("dist/Bakery-run.html").href);
  const snap = async (n) => {
    if (process.env.REVIEW_DIR)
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
  await wait("Walk up");
  await snap("enter");
  await press("f");
  await p.click("#yes");
  await p.waitForSelector("#message");
  await walk("Aim");
  await look(110, 64);
  await wait("Pick up Sourdough");
  await snap("pick");
  await press("e");
  await wait("Return");
  await look(0, 320);
  await wait("Stow Sourdough");
  await press("e");
  await wait("Take Sourdough");
  await snap("stowed");
  await press("e");
  await wait("Stow Sourdough");
  await look(0, -320);
  await wait("Return");
  await press("e");
  await wait("Pick up Sourdough");
  await press("e");
  await wait("Return");
  await press("b");
  await wait("Follow");
  await look(760, -20);
  await walk("Check out");
  await snap("checkout");
  await press("e");
  await snap("pay");
  await p.click("#yes");
  await p.waitForSelector("#finish");
  await snap("win");
  assert.match(await p.textContent("#verdict"), /points/);
  assert.match(await p.textContent("#receipt"), /Text −10/);
  await p.click("#again");
  await wait("Walk up");
  await walk("Aim");
  await look(110, 64);
  await wait("Pick up Sourdough");
  await press("e");
  await wait("Return");
  await press("b");
  await wait("Follow");
  await look(760, -20);
  await walk("Check out");
  await press("e");
  await p.click("#no");
  await p.waitForSelector("#finish");
  await snap("lose");
  assert.equal(await p.textContent("#verdict"), "Game over");
  assert.match(await p.textContent("#receipt"), /Bag −1/);
  assert.deepEqual(errors, []);
  console.log(
    "Verified movement, phone, return, basket, checkout, both verdicts and penalties.",
  );
} finally {
  await browser.close();
}
