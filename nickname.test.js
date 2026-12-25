import {goods,basketPoints} from "./game/market-data.js";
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
  const schema = readFileSync(new URL("./api/schema.sql", import.meta.url), "utf8");
  db.exec(schema);
  const seeded = () => db.prepare("SELECT * FROM starter_scores ORDER BY size, nickname").all();
  const targets = seeded();
  assert.equal(targets.length, 25);
  assert.ok(targets.every(t => t.ms > 0 && t.ms < 420000));
  db.exec(schema);
  assert.deepEqual(seeded(), targets);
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
  assert.equal(attempts().length, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM challenges").get().n, 0);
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
  const numeric = (await board.json()).rows;
  assert.equal(numeric.length, 6);
  assert.deepEqual(numeric.filter(row => !row.seeded), [
    {
      nickname: "HubbyExpress",
      place: 1, total: 6, seededTotal: 5, seeded: 0, mine: 0,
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
  const finish = (extraMinutes, tip) =>
    worker.fetch(
      new Request(origin + "/api/finish", {
        method: "POST",
        headers: { origin, cookie: token, "content-type": "application/json" },
        body: JSON.stringify({
          ...attempt,
          asks: ["Steak", "Bread"],
          open: false,
          beerOpen: false,
          bag: true,
          extraMinutes,
          tip,
        }),
      }),
      { DB },
    );
  for (const minutes of [0, -1, 0.5, 3])
    assert.equal((await finish(minutes)).status, 400);
  for (const invalid of ["Not on the list", ["Steak","Bread"], 25, true])
    assert.equal((await finish(1, invalid)).status, 400);
  const result = await finish(1, "Bread");
  assert.equal(result.status, 200);
  const win = await result.json();
  assert.ok(win.ms >= 310000);
  const order = attempt.items.map(n => goods.find(p => p.name === n));
  assert.equal(win.points, basketPoints(order, order) + win.bonus - 25 - 25 - 20);
  assert.equal(win.global.place, 1);
  assert.equal(win.global.total, 6);
  assert.equal(win.challenge, "/challenge/" + attempt.id);
  const env = {
    DB,
    ASSETS: {
      fetch: () =>
        new Response(
          '<title>Title</title><!-- preview --><!-- end preview --><div id="challenge" hidden><!-- target --></div>',
        ),
    },
  };
  const address = origin + win.challenge;
  const shared = async () =>
    (await worker.fetch(new Request(address), env)).text();
  const html = await shared();
  assert.ok(html.includes('property="og:image" content="' + address + '.png"'));
  assert.ok(html.includes('data-points="' + win.points + '"'));
  assert.ok(html.includes('data-size="' + attempt.items.length + '"'));
  assert.ok(html.includes("HubbyExpress"));
  assert.equal(html.includes(token.slice(7)), false);
  assert.equal(
    (
      await worker.fetch(new Request(address + ".png", { method: "HEAD" }), env)
    ).headers.get("content-type"),
    "image/png",
  );
  const rematch = await (
    await list(
      { nickname: "NewAlias", targetSize: attempt.items.length },
      token,
    )
  ).json();
  assert.equal(rematch.items.length, attempt.items.length);
  assert.equal(await shared(), html);
  assert.equal(
    (await worker.fetch(new Request(origin + "/challenge/" + rematch.id), env))
      .status,
    404,
  );
  const ranked = await worker.fetch(
    new Request(origin + "/api/board?size=global", {
      headers: { cookie: token },
    }),
    env,
  );
  const { rows } = await ranked.json();
  assert.equal(rows[0].total, 6);
  assert.deepEqual(rows.slice(1).map(r=>[r.nickname,r.points]), [
    ["RocketPear",917],["SalsaSam",678],["BeanThere",508],["LoafCoach",430],["SlowKiwi",425]
  ]);
  assert.ok(rows.slice(1).every(r=>r.seeded && !r.mine));
  assert.equal(rows[0].seeded, 0);
  assert.equal(rows[0].mine, 1);
  assert.equal(rows[0].nickname, "NewAlias");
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

  // The start write can succeed even if its acknowledgement never arrives.
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push(path);
    if (path === "/api/list")
      return Response.json({
        nickname: "HubbyExpress",
        id: "demo",
        items: Array(8).fill("Sourdough"),
      });
    if (path === "/api/start") throw new Error("response timed out");
    assert.equal(JSON.parse(options.body).id, "demo");
    return Response.json({
      points: 730,
      ms: 41000,
      challenge: "/challenge/demo",
    });
  };
  const cart = await board.prepare(list, "HubbyExpress");
  board.start(false, 8);
  const win = await board.finish({ win: true, score: 740 }, 40, cart, {});
  assert.deepEqual(calls, ["/api/list", "/api/start", "/api/finish"]);
  assert.equal(win.challenge, "/challenge/demo");
  assert.equal(saved.scores8[0].points, 730);
});

test("tier leaderboards group historical lengths before choosing each player's best", async (t) => {
  const sqlite = process.getBuiltinModule?.("node:sqlite");
  if (!sqlite) return t.skip("Requires Node with built-in SQLite");
  const db = new sqlite.DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync(new URL("./api/schema.sql", import.meta.url), "utf8"));
  db.exec("INSERT INTO players(id,nickname) VALUES ('1','Lemon'),('2','Pear')");
  const insert=db.prepare("INSERT INTO attempts(id,player,wanted,created,finished,points,ms,size) VALUES(?,?,'[]',0,1,?,?,?)");
  insert.run("a","1",765,75000,8);
  insert.run("b","1",780,78000,9);
  insert.run("c","1",975,62000,10);
  insert.run("d","1",975,61000,11);
  insert.run("e","2",780,69000,8);
  insert.run("f","2",555,91000,12);
  insert.run("g","2",null,31000,11);
  const DB={ prepare: sql=>({ bind:(...args)=>({ all:()=>({results:db.prepare(sql).all(...args)}) }) }) };
  for (const [tier,expected] of [
    ["global",[11,8]],["quick",[8,9]],["weekly",[11]],["haul",[12]],
  ]) {
    const response=await worker.fetch(new Request("https://runner.test/api/board?size="+tier),{DB});
    const {rows}=await response.json();
    assert.deepEqual(rows.filter(r=>!r.seeded).map(row=>row.size),expected);
    assert.ok(rows.every((r,i)=>r.place===i+1&&r.total===expected.length+5));
    assert.equal(new Set(rows.map(row=>row.nickname)).size,rows.length);
    assert.deepEqual(rows.filter(r=>r.seeded).map(r=>r.points),
      tier==="quick"?[883,648,461,381,358]:tier==="weekly"?[892,672,492,415,398]:[917,678,508,430,425]);
    assert.ok(rows.every((r,i)=>!i || r.points<=rows[i-1].points));
    assert.ok(rows.every(r=>tier==="global" || (r.size===12?"haul":r.size<10?"quick":"weekly")===tier));
  }
  db.exec("UPDATE players SET nickname='rocketPEAR' WHERE id='2'");
  const board = async () => (await (await worker.fetch(
    new Request("https://runner.test/api/board?size=global"),{DB})).json()).rows;
  const combined = await board();
  assert.equal(combined.length,6);
  assert.equal(combined[1].seededTotal,4);
  assert.equal(combined[1].nickname,"rocketPEAR");
  assert.equal(combined[1].seeded,0);
  assert.equal(combined[1].points,780);
  const player="12345678-1111-2222-3333-012345678901";
  const add=db.prepare("INSERT INTO players(id,nickname) VALUES (?,?)");
  for(let i=0;i<20;i++){
    add.run("p"+i,"Racer"+i);
    insert.run("q"+i,"p"+i,990,78000+i,8);
  }
  add.run(player,"LastRunner");
  insert.run("last",player,1,145000,12);
  assert.equal((await board()).length,20);
  const { rows }=await (await worker.fetch(new Request("https://runner.test/api/board?size=global",{
    headers:{cookie:"runner="+player}
  }),{DB})).json();
  assert.equal(rows.length,21);
  assert.equal(rows.at(-1).seededTotal,4);
  assert.equal(rows.at(-1).place,27);
  assert.equal(rows.at(-1).mine,1);
});
