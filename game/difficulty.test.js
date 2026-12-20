import test from "node:test";
import assert from "node:assert/strict";
import { runSession, runs, runForSize, bestByName } from "./difficulty.js";
import { makeList } from "./market-data.js";

test("each difficulty starts at its minimum then draws only from that tier", (t) => {
  let cookies = new Set();
  globalThis.document = {
    get cookie() {
      return [...cookies].join("; ");
    },
    set cookie(v) {
      assert.doesNotMatch(v, /max-age|expires/i);
      cookies.add(v.split(";")[0]);
    },
  };
  t.after(() => delete globalThis.document);
  const tab = runSession();
  for (const run of runs) {
    const high = () => 0.9999;
    const min = run.sizes[0],
      max = run.sizes.at(-1);
    assert.equal(tab.size(run, high), min);
    assert.equal(tab.size(run, high), min);
    tab.start(run);
    const reloaded = runSession();
    assert.equal(reloaded.size(run, high), max);
    assert.equal(
      reloaded.size(run, () => 0),
      min,
    );
    for (const n of run.sizes) {
      assert.equal(makeList([], Math.random, n).length, n);
      assert.equal(runForSize(n), run);
    }
  }
  cookies.clear();
  assert.equal(
    runSession().size(runs[0], () => 0.9),
    8,
  );
});
test("blocked storage still tracks the current game", () => {
  const session = runSession();
  session.start(runs[0]);
  assert.equal(
    session.size(runs[0], () => 0.95),
    9,
  );
  assert.equal(
    session.size(runs[1], () => 0.95),
    10,
  );
});
test("combined local boards keep the best score per name and break ties by time", () => {
  const rows = [
    { nickname: "Joe", points: 980, ms: 60000 },
    { nickname: "JoE", points: 980, ms: 40000 },
    { nickname: "Al", points: 990, ms: 70000 },
  ];
  assert.deepEqual(bestByName(rows), [rows[2], rows[1]]);
});
