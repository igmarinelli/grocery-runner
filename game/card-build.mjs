import { mkdir, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { constants, deflateRawSync, gzipSync } from "node:zlib";
import opentype from "opentype.js";
import sharp from "sharp";

const width = 1200,
  height = 630,
  stride = width * 3 + 1;
const font = opentype.loadSync(
  fileURLToPath(
    new URL(
      "../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff",
      import.meta.url,
    ),
  ),
);
const svg = (w, h, content) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${content}</svg>`,
  );
const path = (text, x, y, size, fill) =>
  `<path fill="${fill}" d="${font.getPath(text, x, y, size).toPathData(2)}"/>`;
const lime = "#d1ff44",
  cream = "#fff8de";

async function background() {
  const quote = "Beat me at Grocery Runner";
  const size = 45;
  const start = "Beat me at ";
  const plate = svg(
    width,
    height,
    `
    <defs>
      <linearGradient id="forest" x1="20%" y1="0%" x2="65%" y2="100%">
        <stop stop-color="#113f30"/><stop offset=".58" stop-color="#09291f"/><stop offset="1" stop-color="#041a14"/>
      </linearGradient>
      <linearGradient id="shine" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#b6ff45" stop-opacity="0"/><stop offset=".6" stop-color="#b6ff45" stop-opacity=".19"/><stop offset="1" stop-color="#b6ff45" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="M0 0H712L468 630H0Z" fill="#041911" opacity=".58"/>
    <path d="M0 0H691L447 630H0Z" fill="url(#forest)"/>
    <path d="M0 0H620L0 132ZM0 141L294 95L0 175ZM0 444L512 389L0 474Z" fill="#b5f484" opacity=".038"/>
    <path d="M641 0H691L447 630H397Z" fill="url(#shine)"/>
    <path d="M692 0H702L634 175H624ZM627 0H654L600 138H573ZM602 0H616L563 138H549Z" fill="${lime}"/>
    <path d="M350 59H352V130H350Z" fill="#9ad7a8" opacity=".34"/>
    <path d="M65 199h13l-21 39H44Zm21 0h8l-21 39h-8Z" fill="${lime}"/>
    <path d="M55 484H498l-2 2H55Z" fill="#9ad7a8" opacity=".34"/>
    <path d="M38 500H566L532 580H17Z" fill="#041b14"/>
    ${path(start, 53, 556, size, cream)}
    ${path(quote.slice(start.length), 53 + font.getAdvanceWidth(start, size), 556, size, lime)}
    <path d="M516 527h8l8 13-16 13h-9l16-13zM530 527h8l8 13-16 13h-9l16-13z" fill="${lime}"/>
  `,
  );
  const logo = await sharp(
    readFileSync(new URL("./brand/logo.svg", import.meta.url)),
    { density: 180 },
  )
    .resize(283)
    .png()
    .toBuffer();
  return sharp(fileURLToPath(new URL("./brand/share.jpg", import.meta.url)))
    .resize(width, height)
    .composite([{ input: plate }, { input: logo, left: 50, top: 14 }])
    .removeAlpha()
    .raw()
    .toBuffer();
}

// Prepare alpha masks once. The Worker needs neither native font libraries nor SVG.
async function masks() {
  const glyphs = {},
    bytes = [];
  let offset = 0;
  async function add(id, text, size) {
    const outline = font.getPath(text, 0, 0, size);
    const { x1, x2, y1, y2 } = outline.getBoundingBox();
    const x = Math.floor(x1),
      y = Math.floor(y1);
    const w = Math.ceil(x2) - x,
      h = Math.ceil(y2) - y;
    const mask = await sharp(svg(w, h, path(text, -x, -y, size, "white")))
      .extractChannel(3)
      .raw()
      .toBuffer();
    glyphs[id] = {
      x,
      y,
      w,
      h,
      offset,
      advance: font.getAdvanceWidth(text, size),
    };
    bytes.push(mask);
    offset += mask.length;
  }
  for (const char of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-")
    await add("name" + char, char, 60);
  for (const char of "0123456789") await add("score" + char, char, 234);
  await add("pts", "PTS", 61);
  for (let n = 8; n <= 12; n++) await add("items" + n, n + " items", 43);
  return { glyphs, alpha: gzipSync(Buffer.concat(bytes)) };
}

// Deflate the hero at build time. Store only the editable prefix of selected
// scanlines in uncompressed DEFLATE blocks so the Worker can paint in place.
function template(rgb) {
  const blocks = [Buffer.from([0x78, 0x01])],
    rows = {};
  let length = 2,
    a = 1,
    b = 0;
  function push(data) {
    blocks.push(data);
    length += data.length;
  }
  const raw = Buffer.alloc(height * stride);
  function rightEdge(y) {
    return y >= 79 && y < 115
      ? 516
      : y >= 187 && y < 257
        ? 550
        : y >= 269 && y < 455
          ? 509
          : 0;
  }
  for (let y = 0; y < height; y++) {
    const source = y * width * 3,
      dest = y * stride + 1;
    rgb.copy(raw, dest, source, source + width * 3);
    if (rightEdge(y)) continue;
    // PNG Sub filter for immutable parts of the picture.
    raw[dest - 1] = 1;
    for (let i = 3; i < width * 3; i++) raw[dest + i] -= rgb[source + i - 3];
  }
  for (const v of raw) {
    a = (a + v) % 65521;
    b = (b + a) % 65521;
  }
  let cursor = 0;
  for (let y = 0; y < height; y++) {
    const endX = rightEdge(y);
    if (!endX) continue;
    const start = y * stride + 1;
    push(
      deflateRawSync(raw.subarray(cursor, start), {
        finishFlush: constants.Z_SYNC_FLUSH,
      }),
    );
    const bytes = endX * 3;
    const header = Buffer.alloc(5);
    header.writeUInt16LE(bytes, 1);
    header.writeUInt16LE(65535 - bytes, 3);
    push(header);
    rows[y] = length;
    cursor = start + bytes;
    push(raw.subarray(start, cursor));
  }
  push(deflateRawSync(raw.subarray(cursor)));
  return { rows, a, b, idat: Buffer.concat(blocks) };
}

export async function buildCard(webDir) {
  const [rgb, { glyphs, alpha }] = await Promise.all([background(), masks()]);
  const { rows, a, b, idat } = template(rgb);
  const meta = Buffer.from(JSON.stringify({ rows, a, b, glyphs }));
  const header = Buffer.alloc(8);
  header.writeUInt32BE(meta.length);
  header.writeUInt32BE(alpha.length, 4);
  const dir = join(webDir, "assets");
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "score-card.bin"),
    Buffer.concat([header, meta, alpha, idat]),
  );
}
