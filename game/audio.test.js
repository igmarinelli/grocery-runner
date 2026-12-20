import test from "node:test";
import assert from "node:assert/strict";
import { roomMix } from "./lounge.js";
import { pickReply, replies } from "./replies.js";
import { murmur } from "./murmur.js";
import { makeAudio } from "./audio.js";

// Silent numerical checks only. The test never opens a browser or an output.
function createBuffer(channels, length, rate) {
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return { duration: length / rate, getChannelData: (index) => data[index] };
}
test("conversation loops have headroom, stable levels and no DC", () => {
  let seed = 8665;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const seconds of [13, 17]) {
    const samples = murmur({ createBuffer }, seconds, random).getChannelData(0);
    let sum = 0,
      power = 0,
      peak = 0;
    for (const x of samples) {
      sum += x;
      power += x * x;
      peak = Math.max(peak, Math.abs(x));
    }
    assert.ok(peak < 0.85);
    assert.ok(Math.abs(sum / samples.length) < 0.00001);
    assert.ok(Math.abs(Math.sqrt(power / samples.length) - 0.07) < 0.0001);
  }
});

test("store sounds require active play; dialogue ducks them and blur stops all sources", async (t) => {
  const timers = new Map(),
    sources = [],
    buses = [],
    pans = [],
    clips = [];
  const substitute = (key, value) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() =>
      original
        ? Object.defineProperty(globalThis, key, original)
        : delete globalThis[key],
    );
  };
  substitute("setTimeout", (fn, ms) => {
    timers.set(fn, ms);
    return fn;
  });
  substitute("clearTimeout", (fn) => timers.delete(fn));
  const next = () => {
    assert.equal(timers.size, 1);
    const [fn] = timers.keys();
    timers.delete(fn);
    fn();
  };
  const doc = Object.assign(new EventTarget(), {
    hasFocus: () => true,
    hidden: false,
  });
  const win = new EventTarget();
  substitute("document", doc);
  substitute("window", win);
  substitute("__MARKET__", true);
  substitute(
    "__SPEECH__",
    Array.from({ length: 54 }, (_, i) => String(i)),
  );
  substitute(
    "Audio",
    class {
      constructor(id) {
        this.id = Number(id);
        clips.push(this);
      }
      setAttribute() {}
      async play() {
        this.onplaying();
      }
      pause() {
        this.paused = true;
      }
    },
  );
  const control = () => ({
    setTargetAtTime(value) {
      this.changes = (this.changes || 0) + 1;
      this.value = value;
    },
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  function source() {
    return {
      start() {
        sources.push(this);
      },
      stop(t) {
        this.stopAt = t;
      },
      connect() {},
      frequency: control(),
      playbackRate: {},
    };
  }
  const ctx = {
    createBuffer,
    sampleRate: 48000,
    currentTime: 0,
    createGain() {
      const gain = control();
      buses.push(gain);
      return { gain, connect() {} };
    },
    createStereoPanner() {
      const pan = control();
      pans.push(pan);
      return { pan, connect() {} };
    },
    createBiquadFilter: () => ({ connect() {}, frequency: {}, Q: {} }),
    createBufferSource: source,
    createOscillator: source,
  };
  substitute("__MESSAGE__", "YWJj");
  const sound = createBuffer(2, 20, 44100);
  ctx.decodeAudioData = async (bytes) => {
    assert.equal(new TextDecoder().decode(bytes), "abc");
    return sound;
  };
  const fx = makeAudio(ctx);
  await fx.ping();
  assert.equal(sources.at(-1).buffer, sound);
  assert.equal(buses.at(-1).value, 0.24);
  const beforePing = sources.length;
  const waiting = fx.ping();
  win.dispatchEvent(new Event("blur"));
  await waiting;
  await fx.ping();
  assert.equal(sources.length, beforePing);
  win.dispatchEvent(new Event("focus"));
  assert.equal(timers.size, 0);
  fx.inside(true);
  fx.inside(false);
  assert.equal(timers.size, 0);
  fx.inside(true);
  fx.inside(true);
  next();
  await Promise.resolve();
  assert.equal(sources.filter((s) => s.loop).length, 5);
  assert.equal(
    sources.filter((s) => s.loop && s.buffer.duration === 96).length,
    2,
  );
  const [normal, suspense] = buses.slice(-2);
  const beforeTip = sources.length;
  fx.sunnyTip();
  const taps = sources.slice(beforeTip);
  assert.equal(taps.length, 4);
  assert.ok(taps.every(s => !s.buffer), "no phone recording on a tip");
  assert.ok(Math.abs(taps[2].stopAt - taps[0].stopAt - 0.125) < 1e-6);
  const beforeStep = sources.length;
  fx.step(1);
  fx.step(1);
  assert.equal(sources.length, beforeStep + 1);
  assert.equal(sources.at(-1).buffer.duration, 0.16);
  assert.equal(normal.value, roomMix.music);
  assert.equal(suspense.value, 0);
  fx.tense(true);
  assert.equal(normal.value, 0);
  assert.equal(suspense.value, roomMix.suspense);
  const calls = suspense.changes;
  for (let i = 0; i < 200; i++) fx.tense(true);
  assert.equal(
    suspense.changes,
    calls,
    "no gain automation on repeated frames",
  );
  fx.tense(false);
  assert.equal(normal.value, roomMix.music);
  assert.equal(suspense.value, 0);
  next();
  assert.ok(pans[1].value < 0 && pans[2].value > 0);
  assert.ok(sources.length >= 6);
  fx.speak(0, "Hello", 0);
  assert.equal(buses[1].value, 0.31);
  clips.at(-1).currentTime = 0.83;
  assert.equal(fx.speechTime, 0.83);
  clips.at(-1).onended();
  assert.equal(fx.speechTime, undefined);
  assert.equal(buses[1].value, 1);
  fx.speak(0, "Hello", 0);
  // Bonus feedback is independent of the voice duck and the music crossfade.
  fx.tense(true);
  fx.minutePickup();
  const bonus = sources.at(-1).buffer;
  assert.equal(bonus.duration, 0.96);
  const pcm = bonus.getChannelData(0);
  const peak = pcm.reduce((p, n) => Math.max(p, Math.abs(n)), 0);
  const rms = Math.sqrt(pcm.reduce((p, n) => p + n * n, 0) / pcm.length);
  assert(peak > 0.1 && peak < 0.4);
  assert(rms > 0.03 && rms < 0.09);
  assert.equal(pcm[0], 0);
  assert.equal(pcm.at(-1), 0);
  fx.tense(false);
  fx.minutePickup();
  assert.equal(sources.at(-1).buffer, bonus);
  assert.equal(buses[1].value, 0.31);
  t.diagnostic(
    "Minute chime RMS " +
      (20 * Math.log10(rms)).toFixed(2) +
      " dBFS, peak " +
      peak.toFixed(3),
  );
  fx.gameOver();
  assert.ok(Math.abs(sources.at(-1).buffer.duration - 1.35) < 0.0001);
  win.dispatchEvent(new Event("blur"));
  assert.equal(timers.size, 0);
  assert.equal(buses[0].value, 0);
  assert.ok(clips.at(-1).paused);
  assert.ok(sources.every((src) => src.stopAt <= 0.15));
  const count = sources.length;
  fx.ping();
  fx.minutePickup();
  fx.gameOver();
  fx.speak(0, "Hello", 0);
  assert.equal(sources.length, count);
  assert.equal(clips.length, 2);
  win.dispatchEvent(new Event("focus"));
  next();
  fx.toggle();
  const whileMuted = sources.length;
  fx.sunnyTip();
  fx.minutePickup();
  assert.equal(sources.length, whileMuted);
  assert.equal(timers.size, 0);
  fx.toggle();
  next();
  doc.hidden = true;
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(timers.size, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event("visibilitychange"));
  next();
  fx.inside(false);
  const afterStop = sources.length;
  fx.minutePickup();
  await Promise.resolve();
  assert.equal(
    sources.length,
    afterStop,
    "pending tracks cannot start after exit",
  );
  assert.equal(timers.size, 0);
  assert.ok(sources.every((src) => src.stopAt <= 0.15));

  // Mock only the caption and media events. No browser, speech engine,
  // sound card, microphone or third-party service is used.
  let caption;
  doc.body = {
    append(node) {
      caption = node;
    },
  };
  doc.createElement = () => ({
    setAttribute() {},
    append(...nodes) {
      this.lastElementChild = nodes.at(-1);
    },
  });
  fx.inside(true);
  fx.cashier("You ready, babe?", 10);
  const started = clips.length;
  assert.equal(clips.at(-1).id, 10);
  fx.shopper(0, "Hello", 0);
  assert.equal(clips.length, started);
  assert.equal(caption, undefined);
  clips.at(-1).onended();
  assert.equal(fx.speaking, true);
  fx.speak(0, "Wait", 0);
  assert.equal(clips.length, started);
  const [delayed] = [...timers].find(([, delay]) => delay === 190);
  timers.delete(delayed);
  delayed();
  assert.equal(clips.length, started + 1);
  assert.ok([50, 52].includes(clips.at(-1).id));
  assert.equal(
    caption.lastElementChild.textContent,
    replies.get(clips.at(-1).id),
  );
  assert.equal(caption.hidden, false);
  clips.at(-1).onended();
  assert.equal(caption.hidden, true);
  assert.equal(fx.speaking, false);
  fx.cashier("You ready, babe?", 10);
  clips.at(-1).onended();
  win.dispatchEvent(new Event("blur"));
  assert.equal(timers.size, 0);
  assert.equal(fx.speaking, false);
});

test("replies fit each speaker and occasionally leave a passing remark unanswered", () => {
  assert.equal(
    pickReply(0, null, () => 0.1),
    47,
  );
  assert.equal(
    pickReply(0, null, () => 0.91),
    undefined,
  );
  assert.equal(
    pickReply(1, null, () => 0.05),
    48,
  );
  assert.equal(
    pickReply(1, 48, () => 0.05),
    49,
  );
  assert.equal(
    pickReply(5, null, () => 0.05),
    53,
  );
  assert.equal(
    pickReply(10, 52, () => 0.9),
    50,
  );
  assert.equal(
    pickReply(11, 51, () => 0.1),
    52,
  );
  assert.equal(
    pickReply(11, 52, () => 0.9),
    51,
  );
  assert.equal(pickReply(46), undefined);
});

import { footfall } from "./footsteps.js";
test("all four shoe samples fade to silence without high-frequency spikes", () => {
  for (let i = 0; i < 4; i++) {
    const values = footfall({ createBuffer }, i).getChannelData(0);
    assert.equal(Math.abs(values[0]), 0);
    assert.equal(Math.abs(values.at(-1)), 0);
    assert(Math.max(...values.map(Math.abs)) <= 0.03601);
    const maxDelta = values.reduce(
      (d, x, k) => Math.max(d, Math.abs(x - (values[k - 1] ?? 0))),
      0,
    );
    assert(maxDelta < 0.005, "Largest adjacent sample difference: " + maxDelta);
  }
});
