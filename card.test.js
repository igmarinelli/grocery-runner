import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { buildCard } from "./game/card-build.mjs";
import { scoreCard } from "./api/card.js";

const url = "https://groceries.example/share/123.png";
const run = { nickname: "Coffee_Challenge-777", points: 1150, size: 10 };

test("social PNG contains the full nickname, score and item count without altering the hero or challenge", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "grocery-card-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildCard(dir);
  const art = await readFile(join(dir, "assets", "score-card.bin"));
  const env = {
    ASSETS: {
      async fetch(u) {
        assert.equal(
          String(u),
          "https://groceries.example/assets/score-card.bin",
        );
        return new Response(art);
      },
    },
  };
  async function render(fields) {
    const png = await scoreCard({ ...run, ...fields }, env, url);
    assert.ok(png instanceof Uint8Array);
    const bytes = Buffer.from(png);
    for (let i = 8; i < bytes.length;) {
      const end = i + 8 + bytes.readUInt32BE(i);
      assert.equal(bytes.readUInt32BE(end), crc32(bytes.subarray(i + 4, end)));
      i = end + 4;
    }
    const { info, data } = await sharp(bytes)
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height, info.channels], [1200, 630, 3]);
    return data;
  }
  const base = await render(run);
  for (const [fields, top, bottom] of [
    [{ nickname: "Coffee_Challenge-778" }, 185, 256],
    [{ nickname: "W".repeat(20) }, 185, 256],
    [{ nickname: "I_M" }, 185, 256],
    [{ points: 0 }, 270, 455],
    [{ points: 987 }, 270, 455],
    [{ points: 8888 }, 270, 455],
    ...[8, 9, 11, 12].map((size) => [{ size }, 75, 115]),
  ]) {
    const pixels = await render(fields);
    assert.ok(!base.equals(pixels));
    for (let y = 0; y < 630; y++) {
      const left = (y * 1200 + (y >= top && y < bottom ? 550 : 0)) * 3;
      const right = (y + 1) * 1200 * 3;
      assert.ok(
        base.subarray(left, right).equals(pixels.subarray(left, right)),
      );
    }
  }
  assert.ok(base.equals(await render(run)));
});

test("card generation rejects unsupported values before requesting any assets", async () => {
  for (const bad of [
    { nickname: "XX!" },
    { nickname: "a".repeat(21) },
    { size: 7 },
    { points: NaN },
    { points: -1 },
    { points: 1e10 },
  ]) {
    await assert.rejects(scoreCard({ ...run, ...bad }, {}, url), RangeError);
  }
  const missing = {
    ASSETS: { fetch: () => new Response(null, { status: 404 }) },
  };
  await assert.rejects(scoreCard(run, missing, url), /Missing score card art/);
});
