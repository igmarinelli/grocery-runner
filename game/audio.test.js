import test from "node:test";
import assert from "node:assert/strict";
import { murmur } from "./murmur.js";
import { makeAudio } from "./audio.js";

// Silent numerical checks only. The test never opens a browser or an output.
function createBuffer(_, length, rate) {
  const data = new Float32Array(length);
  return { duration: length / rate, getChannelData: () => data };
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

test("store sounds require active play; dialogue ducks them and blur stops all sources", (t) => {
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
  substitute("__SPEECH__", ["sample"]);
  substitute(
    "Audio",
    class {
      constructor() {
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
  const fx = makeAudio(ctx);
  assert.equal(timers.size, 0);
  fx.inside(true);
  fx.inside(false);
  assert.equal(timers.size, 0);
  fx.inside(true);
  fx.inside(true);
  next();
  assert.equal(sources.filter((s) => s.loop).length, 3);
  next();
  assert.ok(pans[1].value < 0 && pans[2].value > 0);
  assert.ok(sources.length >= 6);
  fx.speak(0, "Hello", 0);
  assert.equal(buses[1].value, 0.31);
  clips.at(-1).onended();
  assert.equal(buses[1].value, 1);
  fx.speak(0, "Hello", 0);
  win.dispatchEvent(new Event("blur"));
  assert.equal(timers.size, 0);
  assert.equal(buses[0].value, 0);
  assert.ok(clips.at(-1).paused);
  assert.ok(sources.every((src) => src.stopAt <= 0.15));
  const count = sources.length;
  fx.ping();
  fx.speak(0, "Hello", 0);
  assert.equal(sources.length, count);
  assert.equal(clips.length, 2);
  win.dispatchEvent(new Event("focus"));
  next();
  fx.toggle();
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
  assert.equal(timers.size, 0);
  assert.ok(sources.every((src) => src.stopAt <= 0.15));
});
