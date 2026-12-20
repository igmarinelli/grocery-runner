import { writeFileSync as write } from "node:fs";
import opentype from "opentype.js";
const font = opentype.loadSync(
  "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-900-italic.woff",
);
const basket = `<path fill="#cefa46" d="M5 23H25L28 50H53L64 23H33L30 12H16L14 18H25L26 23H5ZM3 28H20L21 33H1ZM8 38H21L22 43H6Z"/><path stroke="#10231b" stroke-width="4" d="M36 29L35 43M45 29L42 43M54 29L49 43"/><g fill="#fffbed"><circle cx="31" cy="58" r="4.3"/><circle cx="48" cy="58" r="4.3"/></g>`;
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><title>Grocery Runner</title><rect width="72" height="72" rx="14" fill="#10231b"/><g transform="translate(3 0)">${basket}</g></svg>`;
const makeWord = (name, x, y, w, h) => {
  const p = font.getPath(name, 0, 0, 300, {
      kerning: true,
      letterSpacing: -0.014,
    }),
    bb = p.getBoundingBox();
  for (const c of p.commands)
    for (const k of Object.keys(c)) {
      if (k[0] === "x") c[k] = x + ((c[k] - bb.x1) * w) / (bb.x2 - bb.x1);
      if (k[0] === "y") c[k] = y + ((c[k] - bb.y1) * h) / (bb.y2 - bb.y1);
    }
  return p.toPathData(1);
};
const top = makeWord("GROCERY", 85, 84, 790, 169),
  bottom = makeWord("RUNNER", 44, 257, 709, 179);
const ink = "#0b1c16";
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 518" role="img">
<title>Grocery Runner</title>
<defs><path id="g" d="${top}"/><path id="r" d="${bottom}"/>
<linearGradient id="top" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fffef2"/><stop offset=".58" stop-color="#fff9e6"/><stop offset="1" stop-color="#f6dbac"/></linearGradient>
<linearGradient id="lime" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e0ff67"/><stop offset=".55" stop-color="#cbff42"/><stop offset="1" stop-color="#91d830"/></linearGradient></defs>
<g transform="rotate(-5 460 270) skewX(-4) translate(26 0)" stroke-linejoin="round">
<g fill="${ink}" stroke="${ink}" stroke-width="27">
<use href="#g" y="15" x="-4"/><use href="#r" y="17" x="-6"/>
<use href="#g"/><use href="#r"/>
<path d="M711 261H950L912 434H710Z"/>
</g>
<g stroke-width="3" stroke="${ink}"><use href="#g" y="8" fill="#b58755"/><use href="#r" y="9" fill="#398647"/></g>
<use href="#g" fill="url(#top)"/><use href="#r" fill="url(#lime)"/>
<g transform="translate(750 238) scale(2.98)">${basket}</g>
<path fill="#cefa46" d="M823 220l52-58h24l-52 58zm44 0 52-58h12l-52 58z"/>
<path fill="#fff9e9" d="M52 160l26 0-5 18H29Zm-34 34h51l-4 14H0Z"/>
</g></svg>`;
write("game/brand/logo.svg", logo);
write("game/brand/favicon.svg", favicon);
