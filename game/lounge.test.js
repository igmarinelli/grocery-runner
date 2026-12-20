import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chooseTrack, lounge, roomMix, gameOverClip } from "./lounge.js";
import { murmur } from "./murmur.js";

// Numerical harness only, never creates a browser or opens an audio device.
const ctx = {
  createBuffer(channels, length, sampleRate) {
    const samples = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    return { getChannelData: (i) => samples[i], length, sampleRate };
  },
};
function levels(data, gain = 1) {
  let power = 0,
    peak = 0;
  for (const value of data) {
    power += value * value;
    peak = Math.max(peak, Math.abs(value));
  }
  return {
    rmsDb: 20 * Math.log10(gain * Math.sqrt(power / data.length)),
    peak: peak * gain,
  };
}
const tempos = [120, 100, 110, 130, 140];
test("every first song is reachable, new runs draw uniformly from the others", () => {
  const all = tempos.map((_, i) => i);
  for (const previous of [undefined, null, -1, 25, ...all]) {
    const expected = all.filter((i) => i !== previous);
    const draws = expected.map((_, i) =>
      chooseTrack(previous, () => (i + 0.5) / expected.length),
    );
    assert.deepEqual(draws, expected);
    assert.equal(
      chooseTrack(previous, () => 0),
      expected[0],
    );
    assert.equal(
      chooseTrack(previous, () => 1 - Number.EPSILON),
      expected.at(-1),
    );
  }
});
for (const [index, tempo] of tempos.entries())
  test(`${tempo} BPM — both arrangements loop in sync with dialogue headroom and quiet chatter`, async (t) => {
    let yields = 0;
    const { music, suspense, title, bpm } = await lounge(
      ctx,
      () => yields++,
      index,
    );
    assert(yields >= 20, "music synthesis should yield between small batches");
    assert.equal(tempo, bpm);
    assert(title.length > 0);

    assert.equal(music.length, suspense.length);
    assert.equal(music.length / music.sampleRate, 96);
    let seed = 942;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const talk = [13, 17].map((n) => murmur(ctx, n, random).getChannelData(0));
    const chatter = levels(talk[0], Math.max(...roomMix.voices) * 1.15);
    const a = levels(music.getChannelData(0), roomMix.music);
    const right = levels(music.getChannelData(1), roomMix.music);
    const b = levels(suspense.getChannelData(0), roomMix.suspense);
    const sting = gameOverClip(ctx).getChannelData(0);
    for (const mix of [a, right, b]) {
      assert(mix.rmsDb < -38.8 && mix.rmsDb > -40.5);
      assert(mix.peak < 0.09);
      assert(mix.rmsDb > chatter.rmsDb + 18);
    }
    assert(Math.abs(a.rmsDb - b.rmsDb) < 1);
    // Time bonuses can reverse the transition anywhere in the score.
    // Check that the halfway mix never cancels out or spikes, and that
    // the urgent layer actually differs from the regular arrangement.
    const calm = music.getChannelData(0),
      fast = suspense.getChannelData(0);
    let dot = 0,
      power = 0,
      other = 0;
    for (let i = 0; i < calm.length; i += music.sampleRate) {
      let sum = 0;
      for (let j = i; j < i + music.sampleRate; j++) {
        const c = calm[j] * roomMix.music,
          f = fast[j] * roomMix.suspense;
        dot += c * f;
        power += c * c;
        other += f * f;
        sum += ((c + f) * 0.5) ** 2;
      }
      const db = 10 * Math.log10(sum / music.sampleRate);
      assert(db > -48 && db < -37);
    }
    assert(Math.abs(dot / Math.sqrt(power * other)) < 0.8);

    for (const x of [
      music.getChannelData(0),
      music.getChannelData(1),
      suspense.getChannelData(0),
    ])
      assert(Math.abs(x.at(-1) - x[0]) < 0.003);
    assert(levels(sting).peak < 0.17 && levels(sting).peak > 0.05);
    t.diagnostic(
      JSON.stringify({
        title,
        music: a,
        right,
        suspense: b,
        oneConversationAtMaximumGain: chatter,
      }),
    );
    if (
      process.env.LOUNGE_PREVIEW === "1" &&
      Number(process.env.LOUNGE_TRACK ?? 0) === index
    ) {
      writePreview(music, suspense, talk, sting, random);
    }
  });

// Optional offline preview. Both scores, crossfades and final sting use
// the game samples. The mono crowd filters, HVAC and scanner are estimates
// of the room behind them, without the browser's real-time gain automation.
function writePreview(music, suspense, talk, sting, random) {
  const hz = music.sampleRate,
    n = 26 * hz;
  const wav = Buffer.alloc(44 + 4 * n);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(hz, 24);
  wav.writeUInt32LE(4 * hz, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(4 * n, 40);
  let blend = 0,
    air = 0;
  const voices = [0, 0];
  for (let i = 0; i < n; i++) {
    const t = i / hz;
    blend += ((t >= 11 && t < 18 ? 1 : 0) - blend) / (hz * roomMix.transition);
    air += 0.11 * (random() * 2 - 1 - air);
    for (let j = 0; j < 2; j++) {
      const f = t * 8000,
        ix = Math.floor(f),
        p = f - ix;
      const data = talk[j];
      const sample =
        data[ix % data.length] * (1 - p) + data[(ix + 1) % data.length] * p;
      voices[j] += 0.34 * (sample - voices[j]);
    }
    const scan = t - 6.75;
    const checkout =
      scan > 0 && scan < 0.128
        ? Math.sin(2 * Math.PI * 1340 * scan) *
          roomMix.scanner *
          Math.min(1, scan / 0.009) *
          Math.exp(-48 * scan)
        : 0;
    for (let channel = 0; channel < 2; channel++) {
      const guitar = music.getChannelData(channel)[i] * roomMix.music;
      const pulse = suspense.getChannelData(0)[i] * roomMix.suspense;
      const chatter =
        voices[channel] * roomMix.voices[channel] * 0.92 +
        voices[1 - channel] * roomMix.voices[1 - channel] * 0.39;
      const background = air * roomMix.air * 0.7 + chatter + checkout;
      const fade = Math.max(0, Math.min(1, t / 0.35, (24 - t) / 0.22));
      const sample =
        fade * ((1 - blend) * guitar + blend * pulse + background) +
        (sting[i - 24 * hz] || 0);
      wav.writeInt16LE(Math.round(32767 * sample), 44 + 4 * i + 2 * channel);
    }
  }
  mkdirSync("private", { recursive: true });
  writeFileSync("private/lounge-preview.wav", wav, { mode: 0o600 });
}
