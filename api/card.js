import { validateNickname } from "../game/nickname.js";

const width = 1200,
  height = 630,
  stride = width * 3 + 1;
const crcTable = Uint32Array.from({ length: 256 }, (_, c) => {
  for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  return c;
});

// One true-colour IDAT, wrapped in PNG chunk headers and checksums.
function png(idat, adler) {
  const out = new Uint8Array(61 + idat.length);
  const bytes = new DataView(out.buffer);
  out.set([137, 80, 78, 71, 13, 10, 26, 10]);
  let cursor = 8;
  function chunk(name, data, checksum) {
    const len = data.length + (checksum === undefined ? 0 : 4);
    bytes.setUint32(cursor, len);
    cursor += 4;
    const start = cursor;
    out.set(new TextEncoder().encode(name), cursor);
    cursor += 4;
    out.set(data, cursor);
    cursor += data.length;
    if (checksum !== undefined) {
      bytes.setUint32(cursor, checksum);
      cursor += 4;
    }
    let crc = -1;
    for (let i = start; i < cursor; i++)
      crc = (crc >>> 8) ^ crcTable[(crc ^ out[i]) & 255];
    bytes.setUint32(cursor, crc ^ -1);
    cursor += 4;
  }
  chunk("IHDR", [
    0,
    0,
    width >> 8,
    width & 255,
    0,
    0,
    height >> 8,
    height & 255,
    8,
    2,
    0,
    0,
    0,
  ]);
  chunk("IDAT", idat, adler);
  chunk("IEND", []);
  return out;
}

export async function scoreCard({ nickname, points, size }, env, requestURL) {
  if (
    validateNickname(nickname) ||
    nickname !== nickname.trim() ||
    !Number.isInteger(points) ||
    points < 0 ||
    points > 9999 ||
    !Number.isInteger(size) ||
    size < 8 ||
    size > 12
  )
    throw new RangeError("Invalid run for a score card");
  const asset = await env.ASSETS.fetch(
    new URL("/assets/score-card.bin", requestURL),
  );
  if (!asset.ok) throw new Error("Missing score card art");
  const buffer = await asset.arrayBuffer(),
    header = new DataView(buffer);
  const end = 8 + header.getUint32(0),
    start = end + header.getUint32(4);
  const { rows, glyphs, a, b } = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 8, end - 8)),
  );
  const stream = new Response(
    new Uint8Array(buffer, end, start - end),
  ).body.pipeThrough(new DecompressionStream("gzip"));
  const alpha = new Uint8Array(await new Response(stream).arrayBuffer());
  const idat = new Uint8Array(buffer, start);
  let sum = a,
    weighted = b;
  // Adler32 is linear. Update it for painted pixels without decoding the
  // photograph. Each changed byte contributes to its own and all later sums.
  function draw(ids, left, baseline, maxWidth, color, tracking = 0) {
    const glyph = ids.map((k) => glyphs[k]);
    const width =
      glyph.reduce((w, g) => w + g.advance + tracking, 0) - tracking;
    const sx = Math.min(1, maxWidth / width);
    let pen = left;
    for (const g of glyph) {
      const x0 = Math.round(pen + g.x * sx),
        w = Math.round(g.w * sx);
      for (let j = 0; j < g.h; j++) {
        const y = baseline + g.y + j;
        const tint = color(y);
        for (let i = 0; i < w; i++) {
          const xSample = Math.max(0, ((i + 0.5) * g.w) / w - 0.5),
            ix = Math.floor(xSample);
          const index = g.offset + j * g.w + ix;
          const mask =
            alpha[index] +
            (ix + 1 < g.w
              ? (alpha[index + 1] - alpha[index]) * (xSample - ix)
              : 0);
          if (!mask) continue;
          const x = (x0 + i) * 3;
          for (let k = 0; k < 3; k++) {
            const offset = rows[y] + x + k;
            const delta = Math.round(((tint[k] - idat[offset]) * mask) / 255);
            idat[offset] += delta;
            sum += delta;
            weighted += delta * ((height - y) * stride - 1 - x - k);
          }
        }
      }
      pen += (g.advance + tracking) * sx;
    }
    return pen;
  }
  const ivory = () => [255, 249, 228],
    lime = () => [207, 255, 68];
  draw(["items" + size], 367, 111, 157, ivory);
  draw(
    [...nickname].map((c) => "name" + c),
    104,
    238,
    431,
    ivory,
  );
  const digits = [...String(points)].map((c) => "score" + c);
  draw(digits, 50, 449, 344, () => [48, 114, 42], 4);
  const right = draw(
    digits,
    52,
    441,
    344,
    (y) => {
      const f = Math.max(0, Math.min(1, (y - 278) / 165));
      return [227 - 50 * f, 255 - 17 * f, 111 - 85 * f];
    },
    4,
  );
  draw(["pts"], right + 15, 440, 82, lime);
  const mod = (n) => ((n % 65521) + 65521) % 65521;
  return png(idat, mod(weighted) * 65536 + mod(sum));
}
