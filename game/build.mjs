import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { readFileSync as file, mkdirSync, writeFileSync } from "node:fs";
const js = (
  await build({
    entryPoints: ["game/run.js"],
    bundle: true,
    write: false,
    loader: { ".jpg": "dataurl", ".glb": "binary" },
    plugins: [
      {
        name: "pack-runner",
        setup(build) {
          build.onLoad({ filter: /Runner\.glb$/ }, ({ path }) => ({
            contents: gzipSync(file(path), { level: 9 }),
            loader: "binary",
          }));
        },
      },
    ],
    minify: true,
    legalComments: "none",
  })
).outputFiles[0].text;
const font = "node_modules/@fontsource-variable/dm-sans/";
const display = "node_modules/@fontsource/barlow-condensed/";
const template = file("game/index.html", "utf8");
const result = template
  .replace("/*CSS*/", () => file("game/main.css", "utf8"))
  .replace("FONT_DATA", () =>
    file(font + "files/dm-sans-latin-wght-normal.woff2", "base64"),
  )
  .replace("DISPLAY_DATA", () =>
    file(display + "files/barlow-condensed-latin-800-italic.woff2", "base64"),
  )
  .replace("LOGO_DATA", () => file("game/brand/logo.svg", "base64"))
  .replace("ICON_DATA", () => file("game/brand/favicon.svg", "base64"))
  .replace("HOME_DATA", () => file("frames/home.png", "base64"))
  .replace("/*CODE*/", () => js)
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
writeFileSync("dist/Bakery-run.html", result);
