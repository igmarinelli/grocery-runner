import test from "node:test";
import assert from "node:assert/strict";
import { tempoControl, skateTrack } from "./skate.js";

test("the clock can accelerate, reverse and resume the selected recording without a jump", () => {
  const events = [];
  const source = {
    playbackRate: {
      cancelScheduledValues() {},
      setValueAtTime(v, t) {
        events.push([v, t]);
      },
      linearRampToValueAtTime(v, t) {
        events.push([v, t]);
      },
    },
  };
  const c = tempoControl(source, 12, 30, false);
  assert.equal(c.elapsed(13), 31);
  c.set(true, 13);
  c.set(true, 13.2);
  assert.equal(events.length, 2);
  c.set(false, 13.75);
  assert.equal(events[2][0], 1.0525);
  assert.ok(Math.abs(c.elapsed(16) - (34 + (2.25 * 0.0525) / 2)) < 1e-6);
  const resumed = tempoControl(source, 18, c.elapsed(16), true);
  assert.equal(source.playbackRate.value, 1.105);
  assert.equal(resumed.elapsed(19), c.elapsed(16) + 1.105);
});
test("private recordings decode after selection and bad files trigger fallback", async () => {
  const selected = "data:audio/mpeg;base64,YWJj";
  const ctx = {
    decodeAudioData(b) {
      assert.equal(new TextDecoder().decode(b), "abc");
      return { duration: 96 };
    },
  };
  assert.equal((await skateTrack(ctx, selected)).recorded, true);
  await assert.rejects(
    skateTrack({ decodeAudioData: () => ({ duration: 0 }) }, selected),
    /Empty/,
  );
});
