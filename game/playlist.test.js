import { test } from "node:test";
import assert from "node:assert/strict";
import { playlist } from "./playlist.js";

test("originals advance on start, persist across reloads, and reset the day after an ace", t => {
  const values = new Map();
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
  }});
  t.after(() => old ? Object.defineProperty(globalThis, "localStorage", old) : delete globalThis.localStorage);
  const a = new Date(2026, 11, 30, 12);
  const b = new Date(2026, 11, 31, 23, 59);
  const c = new Date(2027, 0, 1);
  assert.equal(playlist().start(a), 0);
  assert.equal(playlist().start(a), 3);
  assert.equal(playlist().start(a), 4);
  playlist().finish({win: false, score: 1040}, a);
  playlist().finish({win: true, score: 999}, a);
  assert.equal(playlist().start(b), 4);
  playlist().finish({win: true, score: 1000}, b);
  assert.equal(playlist().start(b), 4);
  assert.equal(playlist().start(c), 0);
  assert.equal(playlist().start(c), 3);
});
