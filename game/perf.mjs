import {silentBrowser} from "./silent-browser.mjs";
import { pathToFileURL } from "node:url";
const browser = await silentBrowser({
  channel: "chrome",
  args: ["--use-angle=metal", "--enable-gpu"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.setDefaultTimeout(7500);
  await p.goto(
    pathToFileURL(
      process.argv.includes("--market")
        ? "dist/Market-run.html"
        : "dist/Bakery-run.html",
    ).href,
  );
  await p.click("#start");
  await p.waitForSelector("#incoming:visible");
  await p.click("#start");
  await p.waitForSelector("#hud:visible");
  await p.waitForTimeout(1200);
  await p.keyboard.down("ArrowRight");
  await p.keyboard.down("w");
  console.log(
    await p.evaluate(async () => {
      const ctx = document.querySelector("#shop").getContext("webgl2");
      const name = ctx.getParameter(
        ctx.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
      const times = [];
      let prev;
      await new Promise((resolve) => {
        function tick(t) {
          if (prev) times.push(t - prev);
          prev = t;
          if (times.length >= 300 || t - begin > 5500) resolve();
          else requestAnimationFrame(tick);
        }
        let begin = performance.now();
        requestAnimationFrame(tick);
      });
      const fps = (1000 * times.length) / times.reduce((a, b) => a + b);
      times.sort((a, b) => a - b);
      return {
        name,
        frames: times.length,
        fps,
        p95: times[Math.floor(times.length * 0.95)],
        width: ctx.drawingBufferWidth,
      };
    }),
  );
} finally {
  await browser.close();
}
