import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const code = (
  await build({ entryPoints: ["src/set.js"], bundle: true, write: false })
).outputFiles[0].text;
const font = readFileSync(
  "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  "base64",
);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", console.error);
  await page.setContent(
    `<style>@font-face{font-family:DM;font-weight:100 1000;src:url(data:font/woff2;base64,${font})}</style>`,
  );
  await page.evaluate(async () => {
    await document.fonts.load("900 130px DM");
  });
  await page.addScriptTag({ content: code });
  mkdirSync("frames", { recursive: true });
  for (let i = 0; i < 8; i++) {
    const data = await page.evaluate((id) => window.draw(id), i);
    writeFileSync(
      "frames/" + i + ".webp",
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
} finally {
  await browser.close();
}
