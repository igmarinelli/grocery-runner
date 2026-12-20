import {silentBrowser} from "./game/silent-browser.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await silentBrowser({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(4000);
  await page.goto(pathToFileURL("dist/index.html").href);
  const snap = async (n) => {
    if (process.env.REVIEW_DIR)
      await page.screenshot({
        path: process.env.REVIEW_DIR + "/" + n + ".png",
      });
  };
  await snap("intro");
  const go = (id) => page.locator('.strip [data-go="' + id + '"]').click();
  const press = (key) => page.keyboard.press(key);
  await go(3);
  await press("r");
  await press("ArrowRight");
  await press("f");
  await page.click("[data-study]");
  await snap("switch");
  await page.click("[data-bread=Italian]");
  await go(5);
  await page.click("[data-bag=false]");
  await go(6);
  assert.equal(await page.textContent(".side h2"), "Game over.");
  await go(4);
  await page.click("[data-bread=Sourdough]");
  await go(6);
  assert.equal(await page.textContent(".side h2"), "507 points.");
  await page.click('[data-tab="1"]');
  for (let i = 0; i < 3; i++) {
    await page.click('[data-route="' + i + '"]');
    await page.focus("input");
    await press("End");
    assert.equal(await page.getAttribute("#pin", "cx"), "44");
  }
  await page.click('[data-route="0"]');
  await snap("route");
  for (let i = 0; i < 3; i++) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-tab="' + i + '"]');
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (i === 0) {
      await go(0);
      await snap("mobile");
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Checked both verdicts, deductions, routes, mobile widths and runtime errors.",
  );
} finally {
  await browser.close();
}
