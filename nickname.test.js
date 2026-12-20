import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "./api/worker.js";
import { scoreboard } from "./game/board.js";
import { randomNickname, validateNickname } from "./game/nickname.js";

test("nickname suggestions fit the same rules as typed names", () => {
  for (const input of [
    "HubbyInAHurry",
    " YesDearExpress ",
    "SourdoughSpouse",
    "A_b-3",
    "A".repeat(20),
  ]) {
    assert.equal(validateNickname(input), "");
  }
  for (const input of [
    null,
    123,
    [],
    "",
    "Hi",
    "2Fast",
    "Yo u",
    "💚",
    "<strong>",
    "A".repeat(21),
  ]) {
    assert.ok(validateNickname(input));
  }
  const names = new Set(Array.from({ length: 2000 }, randomNickname));
  for (const name of names) assert.equal(validateNickname(name), "", name);
  assert.ok(names.size > 200);
});

// Use the production schema with a minimal in-memory D1 binding on Node 22+.
test("players can rename without losing records or claiming another player's name", async (t) => {
  const sqlite = process.getBuiltinModule?.("node:sqlite");
  if (!sqlite) return t.skip("Requires Node with built-in SQLite");
  const db = new sqlite.DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync(new URL("./api/schema.sql", import.meta.url), "utf8"));
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...args) => ({
          first: () => stmt.get(...args) ?? null,
          all: () => ({ results: stmt.all(...args) }),
        }),
      };
    },
    batch: (queries) => queries.map((q) => q.all()),
  };
  const origin = "https://runner.test";
  const list = (body, cookie = "") =>
    worker.fetch(
      new Request(origin + "/api/list", {
        method: "POST",
        headers: { origin, cookie, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      { DB },
    );
  const users = () => db.prepare("SELECT * FROM players").all();
  const attempts = () => db.prepare("SELECT * FROM attempts").all();
  const cookie = (response) => response.headers.get("set-cookie").split(";")[0];

  assert.equal((await list({ nickname: "!" })).status, 400);
  assert.equal(users().length, 0);
  const a = await list({ nickname: "  YesDear  " });
  const token = cookie(a);
  const first = await a.json();
  assert.equal(first.nickname, "YesDear");
  assert.equal((await list({ nickname: "YESDEAR" })).status, 409);
  assert.equal(users().length, 1);
  assert.equal(attempts().length, 1);

  db.prepare(
    "UPDATE attempts SET points=1010, ms=43000, finished=1 WHERE id=?",
  ).run(first.id);
  const saved = attempts()[0];
  const b = await list({});
  assert.equal(b.status, 200);
  const legacy = await b.json();
  assert.equal(validateNickname(legacy.nickname), "");
  assert.equal(
    (await (await list({}, cookie(b))).json()).nickname,
    legacy.nickname,
  );
  const before = users();
  const conflict = await list({ nickname: "YESDEAR" }, cookie(b));
  assert.equal(conflict.status, 409);
  assert.match((await conflict.json()).error, /taken/);
  assert.deepEqual(users(), before);

  for (const nickname of ["yesDear", "HubbyExpress"]) {
    const update = await list({ nickname }, token);
    assert.equal(cookie(update), token);
    assert.equal((await update.json()).nickname, nickname);
  }
  assert.equal(users().length, 2);
  assert.deepEqual(
    attempts().find((a) => a.id === first.id),
    saved,
  );
  const board = await worker.fetch(
    new Request(origin + "/api/board?size=" + first.items.length),
    { DB },
  );
  assert.deepEqual((await board.json()).rows, [
    {
      nickname: "HubbyExpress",
      points: 1010,
      ms: 43000,
      size: first.items.length,
    },
  ]);
  // The same server-timed attempt can finish after five minutes only
  // with a valid extension. The saved race time is never discounted.
  const attempt = await (await list({}, token)).json();
  db.prepare("UPDATE attempts SET started=? WHERE id=?").run(
    Date.now() - 310000,
    attempt.id,
  );
  const finish = (extraMinutes) =>
    worker.fetch(
      new Request(origin + "/api/finish", {
        method: "POST",
        headers: { origin, cookie: token, "content-type": "application/json" },
        body: JSON.stringify({
          ...attempt,
          asks: [],
          open: false,
          beerOpen: false,
          bag: true,
          extraMinutes,
        }),
      }),
      { DB },
    );
  for (const minutes of [0, -1, 0.5, 3])
    assert.equal((await finish(minutes)).status, 400);
  const result = await finish(1);
  assert.equal(result.status, 200);
  assert.ok((await result.json()).ms >= 310000);
  assert.equal((await finish(2)).status, 400);
  const requests = await Promise.all(
    ["yesDear", "YesDear"].map((nickname) => list({ nickname })),
  );
  assert.deepEqual(requests.map((r) => r.status).sort(), [200, 409]);
});

test("scoreboard rejects conflicts, remembers accepted names and keeps offline scores", async (t) => {
  const el = {
    append() {},
    querySelector() {
      return this;
    },
    insertAdjacentElement() {},
  };
  const mock = (key, value) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
  };
  mock("document", { body: el, createElement: () => ({ ...el }) });
  mock("location", { protocol: "https:" });
  const sent = [];
  mock("fetch", async (_, options) => {
    sent.push(JSON.parse(options.body));
    if (sent.length === 1)
      return Response.json({ error: "Nickname taken" }, { status: 409 });
    throw Error("offline");
  });
  const saved = {
    nickname: "HoneyExpress",
    scores8: [{ nickname: "Previous", points: 310, ms: 58000 }],
  };
  const create = () =>
    scoreboard(
      { best: el, again: el },
      String,
      (key, fallback) => saved[key] ?? fallback,
      (key, val) => (saved[key] = val),
    );
  const board = create();
  const list = Array(8);
  await assert.rejects(board.prepare(list, ""), /3 to 20/);
  await assert.rejects(board.prepare(list, " YesDear "), /taken/);
  assert.equal(board.nickname, "HoneyExpress");
  assert.equal(saved.nickname, "HoneyExpress");
  assert.equal(await board.prepare(list, " HubbyExpress "), list);
  assert.deepEqual(sent, [
    { nickname: "YesDear" },
    { nickname: "HubbyExpress" },
  ]);
  board.start(false, 8);
  await board.finish({ win: true, score: 617 }, 42, [], {});
  assert.equal(create().nickname, "HubbyExpress");
  assert.deepEqual(
    saved.scores8.map((s) => s.nickname),
    ["HubbyExpress", "Previous"],
  );
});
