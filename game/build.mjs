import { createHash } from "node:crypto";
import { metadata } from "./preview.js";
import { existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { readFileSync as file, mkdirSync, writeFileSync } from "node:fs";
const market = process.argv.includes("--market");
const audit = process.argv.includes("--audit");
const speech = Array.from({ length: 54 }, (_, i) => {
  const f = "game/voices/" + i + ".mp3";
  return market && existsSync(f)
    ? "data:audio/mpeg;base64," + file(f, "base64")
    : null;
});
const message = "game/voices/message.mp3";
const hosted = process.argv.includes("--site");
const webDir = audit ? "dist/site-test" : "dist/site";
const skate = Array.from({length: 5}, (_, i) => {
  const path = "game/voices/skate-" + i + ".mp3";
  if (!market || !existsSync(path)) return null;
  const bytes = file(path);
  if (!hosted) return "data:audio/mpeg;base64," + bytes.toString("base64");
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  const url = "/assets/skate-" + hash + ".mp3";
  mkdirSync(webDir + "/assets", {recursive: true});
  writeFileSync(webDir + url, bytes);
  return url;
});
const output = (
  await build({
    entryPoints: ["game/run.js"],
    bundle: true,
    define: {
      __MESSAGE__: JSON.stringify(market && existsSync(message) ? file(message,"base64") : null),
      __SKATE__: JSON.stringify(skate),
      __SPEECH__: JSON.stringify(speech),
      __MARKET__: String(market),
      __AUDIT__: String(audit),
    },
    write: false,
    outdir: webDir,
    entryNames: "market-[hash]",
    // A shared run lives under /challenge/:id. Always load its textures from the site root.
    publicPath: hosted ? "/" : "",
    assetNames: "assets/[name]-[hash]",
    loader: {
      ".jpg": hosted ? "file" : "dataurl",
      ".png": hosted ? "file" : "dataurl",
      ".glb": "binary",
    },
    plugins: [
      {
        name: "pack-characters",
        setup(build) {
          build.onLoad({ filter: /(Runner|Wife)\.glb$/ }, ({ path }) => ({
            contents: gzipSync(file(path), { level: 9 }),
            loader: "binary",
          }));
        },
      },
    ],
    minify: true,
    legalComments: "none",
  })
).outputFiles;
const js = output.find((f) => f.path.endsWith(".js")).text;
if (hosted) {
  mkdirSync(webDir + "/assets", { recursive: true });
  for (const f of output)
    if (!f.path.endsWith(".js")) writeFileSync(f.path, f.contents);
}
const font = "node_modules/@fontsource-variable/dm-sans/";
const display = "node_modules/@fontsource/barlow-condensed/";
let template = file("game/index.html", "utf8");
const split = hosted && market;
const images = split
  ? output
      .filter((asset) => /\.(png|jpg)$/.test(asset.path))
      .map((asset) => "/assets/" + asset.path.split("/").pop())
  : [];
const bundle = split
  ? output
      .find((f) => f.path.endsWith(".js"))
      .path.split("/")
      .pop()
  : "";
if (market) {
  if (split) {
    const {buildCard}=await import("./card-build.mjs");
    await buildCard(webDir);
    if (Buffer.byteLength(js) > 25 * 1024 * 1024) throw Error("Game exceeds the Cloudflare static asset limit");
    writeFileSync(webDir + "/assets/" + bundle, js);
    writeFileSync(webDir + "/assets/home.png", file("frames/home.png"));
    writeFileSync(webDir + "/assets/share.jpg", file("game/brand/share.jpg"));
    template = template.replace(
      'src="data:image/png;base64,HOME_DATA"',
      'data-src="/assets/home.png"',
    );
  }
  template = template
    .replace("Grocery Runner · The bakery", "Grocery Runner · Holy Foods")
    .replace("<!-- SHARE -->", "<!-- preview -->"+metadata(process.env.SITE_URL)+"<!-- end preview -->")
    .replace("<!-- MOBILE -->", file("game/launch.html", "utf8"))
    .replace("<!-- PROFILE -->", file("game/driver.html", "utf8"))
    .replace(
      "<!-- LOADING -->",
      '<div id="loading" role="status" data-images="' +
        images.join(" ") +
        '" data-bundle="' +
        (split ? "/assets/" + bundle : "") +
        '"><div><span id="loadStep">Opening the store</span><span id="loadValue"></span></div><progress id="loadProgress" aria-label="Loading market" max="100" value="0"></progress></div>',
    )
    .replace(
      "<!-- LAUNCH -->",
      () => "<script>{" + file("game/launch.js", "utf8") + "}</script>",
    );
}
const result = template
  .replace(
    "/*CSS*/",
    () =>
      file("game/main.css", "utf8") +
      (market ? file("game/market.css", "utf8") : ""),
  )
  .replace("FONT_DATA", () =>
    file(font + "files/dm-sans-latin-wght-normal.woff2", "base64"),
  )
  .replace("DISPLAY_DATA", () =>
    file(display + "files/barlow-condensed-latin-800-italic.woff2", "base64"),
  )
  .replace("LOGO_DATA", () => file("game/brand/logo.svg", "base64"))
  .replace("ICON_DATA", () => file("game/brand/favicon.svg", "base64"))
  .replace("HOME_DATA", () => file("frames/home.png", "base64"))
  .replace("/*CODE*/", () =>
    split
      ? ""
      : market
        ? 'if(!document.getElementById("lobby").hidden){' + js + "}"
        : js,
  )
  .replace(
    "LICENSES",
    () =>
      file("node_modules/three/LICENSE", "utf8") +
      "\n" +
      file(font + "LICENSE", "utf8") +
      "\n" +
      file(display + "LICENSE", "utf8"),
  );
mkdirSync("dist", { recursive: true });
writeFileSync(
  hosted
    ? webDir + "/index.html"
    : audit
      ? "dist/test-market.html"
      : market
        ? "dist/Market-run.html"
        : "dist/Bakery-run.html",
  result,
);
