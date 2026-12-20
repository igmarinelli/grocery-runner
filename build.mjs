import {
  readFileSync as read,
  writeFileSync,
  mkdirSync,
  existsSync,
} from "node:fs";
import { build } from "esbuild";
import { marked } from "marked";
const font = "node_modules/@fontsource-variable/dm-sans/";
const js = (
  await build({ entryPoints: ["src/board.js"], bundle: true, write: false })
).outputFiles[0].text;
const concept = ["frames/store.png", "frames/home.png"].every((f) =>
  existsSync(f),
);
const files = concept
  ? ["frames/store.png", "frames/home.png"]
  : Array.from({ length: 8 }, (_, i) => "frames/" + i + ".webp");
const art = files.map(
  (f) => "data:image/" + f.split(".")[1] + ";base64," + read(f, "base64"),
);
const bakery = read("frames/bakery.png", "base64");
const html = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Grocery Runner · Scene review</title>
<style>@font-face{font-family:DM;font-weight:100 1000;src:url(data:font/woff2;base64,${read(font + "files/dm-sans-latin-wght-normal.woff2", "base64")})}
${read("src/style.css")}</style>
<body><header><div class="brand"><svg viewBox="0 0 42 36" width="40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14H40L35 31H15ZM16 14l7-10m11 10L28 4M3 19h4m-6 6h7m14-5v5m6-5v5"/></svg>Grocery Runner</div>
<nav>${["Storyboard", "Store routes", "Build plan"].map((t, i) => '<button data-tab="' + i + '">' + t + "</button>").join("")}</nav></header>
<main><section id="story"></section><section id="map" hidden></section><section id="plan" hidden>${marked.parse(read("docs/plan.md", "utf8"))}</section></main>
<footer>Grocery Runner &nbsp; / &nbsp; Preproduction 01 &nbsp; · &nbsp; ${concept ? "Concept art, not live gameplay" : "Camera studies"}<details><summary>Font license</summary><pre>${read(font + "LICENSE")}</pre></details></footer>
<script>const bakery="data:image/png;base64,${bakery}";const art=${JSON.stringify(art)}; ${js}</script></body></html>`;
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
