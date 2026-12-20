import { challenge } from "./challenge.js";
import { remainingSeconds } from "../game/clock.js";
import { randomNickname, validateNickname } from "../game/nickname.js";
import { practiceRows } from "../game/rivals.js";
import { goods, makeList, review } from "../game/market-data.js";
function reply(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}
const bad = () => reply({ error: "Invalid run" }, 400);
const taken = () =>
  reply({ error: "That nickname is taken. Try another one." }, 409);
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const db = (sql, ...args) => env.DB.prepare(sql).bind(...args);
    if (u.pathname.startsWith("/challenge/")) return challenge(req, env, db);
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const token = req.headers
      .get("cookie")
      ?.match(/(?:^|; *)runner=([a-f0-9-]{36})(?:;|$)/)?.[1];
    // One ranked result per player, across every list size. Include the
    // requesting player's row even if it is outside the first page.
    const globalBoard = async () =>
      (
        await db(
          `
      WITH runs AS (
        SELECT player,points,ms,size,finished,
          ROW_NUMBER() OVER(PARTITION BY player ORDER BY points DESC,ms,finished,id) AS choice
        FROM attempts WHERE points IS NOT NULL
      ), ranked AS (
        SELECT *,COUNT(*) OVER() AS total,
          ROW_NUMBER() OVER(ORDER BY points DESC,ms,finished,player) AS place
        FROM runs WHERE choice=1
      )
      SELECT nickname,points,ms,size,place,total,player=? AS mine
      FROM ranked JOIN players ON player=players.id
      WHERE place<=20 OR player=? ORDER BY place`,
          token ?? "",
          token ?? "",
        ).all()
      ).results;
    const board = async (size) =>
      (
        await db(
          "SELECT nickname,points,ms,size FROM attempts JOIN players ON attempts.player=players.id WHERE points IS NOT NULL AND size=? ORDER BY points DESC,ms,finished LIMIT 20",
          size,
        ).all()
      ).results;
    const path = u.pathname;
    if (path === "/api/board" && req.method === "GET") {
      if (u.searchParams.get("size") === "global") {
        const rows = await globalBoard();
        // Keep computer targets separate from player ranks. Mirror the
        // global rule of one best performance per name across list sizes.
        const best = new Map();
        if (rows.length < 5) {
          const targets = await db("SELECT nickname, ms, size FROM rivals").all();
          for (const target of targets.results) {
            const [rival] = practiceRows(target.size, [target]);
            if (!rival) continue;
            const prev = best.get(rival.nickname);
            if (!prev || rival.points > prev.points ||
              (rival.points === prev.points && rival.ms < prev.ms))
              best.set(rival.nickname, rival);
          }
        }
        const rivals = [...best.values()].sort((a,b) => b.points - a.points || a.ms - b.ms);
        return reply({ rows, rivals });
      }
      const size = Number(u.searchParams.get("size"));
      if (!Number.isInteger(size) || size < 8 || size > 12) return bad();
      const rows = await board(size);
      const targets =
        rows.length < 5
          ? (
              await db(
                "SELECT nickname, ms FROM rivals WHERE size=? ORDER BY slot LIMIT ?",
                size,
                5 - rows.length,
              ).all()
            ).results
          : [];
      return reply({ rows, rivals: practiceRows(size, targets) });
    }
    if (
      req.method !== "POST" ||
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("origin") !== u.origin
    )
      return bad();
    if (Number(req.headers.get("content-length")) > 4096) return bad();
    let b;
    try {
      b = await req.json();
    } catch {
      return bad();
    }
    if (!b || typeof b !== "object") return bad();
    let user = token
      ? await db("SELECT * FROM players WHERE id=?", token).first()
      : null;
    const now = Date.now();
    if (path === "/api/list") {
      const requested = Object.hasOwn(b, "nickname");
      if (requested) {
        const error = validateNickname(b.nickname);
        if (error) return reply({ error }, 400);
      }
      const name = requested ? b.nickname.trim() : null;
      // Guard each write in the same SQLite statement as its availability
      // check. Existing databases have a case-sensitive UNIQUE constraint.
      if (!user) {
        for (let i = 0; i < 4 && !user; i++) {
          const candidate =
            name ??
            (i === 3
              ? "YesDear-" + crypto.randomUUID().slice(0, 8)
              : randomNickname());
          user = await db(
            `INSERT INTO players(id,nickname)
             SELECT ?,? WHERE NOT EXISTS (
               SELECT 1 FROM players WHERE nickname=? COLLATE NOCASE
             ) RETURNING *`,
            crypto.randomUUID(),
            candidate,
            candidate,
          ).first();
          if (!user && requested) return taken();
        }
        if (!user) return reply({}, 503);
      } else {
        const last = await db(
          "SELECT count(*) AS n FROM attempts WHERE player=? AND created>?",
          user.id,
          now - 60000,
        ).first();
        if (last.n >= 12) return reply({ error: "Try again in a minute" }, 429);
        if (requested && name !== user.nickname) {
          // A rename keeps the same cookie identity, history and attempts.
          user = await db(
            `UPDATE players SET nickname=? WHERE id=? AND NOT EXISTS (
               SELECT 1 FROM players WHERE nickname=? COLLATE NOCASE AND id<>?
             ) RETURNING *`,
            name,
            user.id,
            name,
            user.id,
          ).first();
          if (!user) return taken();
        }
      }
      const previous = JSON.parse(user.history);
      const list = makeList(previous, Math.random, b.targetSize);
      const items = list.map((p) => p.name);
      const history = JSON.stringify(
        [...previous, list.map(({ family, name }) => ({ family, name }))].slice(
          -4,
        ),
      );
      const id = crypto.randomUUID();
      await env.DB.batch([
        db(
          "INSERT INTO attempts(id,player,wanted,created,size) VALUES(?,?,?,?,?)",
          id,
          user.id,
          JSON.stringify(items),
          now,
          items.length,
        ),
        db("UPDATE players SET history=? WHERE id=?", history, user.id),
        db(
          "DELETE FROM attempts WHERE created<? AND points IS NULL",
          now - 86400000,
        ),
      ]);
      return reply({ id, items, nickname: user.nickname }, 200, {
        "Set-Cookie":
          "runner=" +
          user.id +
          "; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000" +
          (u.protocol === "https:" ? "; Secure" : ""),
      });
    }
    if (!user || typeof b.id !== "string") return bad();
    if (path === "/api/start") {
      const row = await db(
        "UPDATE attempts SET started=? WHERE id=? AND player=? AND started IS NULL AND created>? RETURNING id",
        now,
        b.id,
        user.id,
        now - 1800000,
      ).first();
      return row ? reply({ ok: true }) : bad();
    }
    if (path !== "/api/finish") return bad();
    const attempt = await db(
      "SELECT * FROM attempts WHERE id=? AND player=? AND started IS NOT NULL AND finished IS NULL",
      b.id,
      user.id,
    ).first();
    if (!attempt) return bad();
    const ms = now - attempt.started;
    const minutes = b.extraMinutes ?? 0;
    const find = (name) => goods.find((p) => p.name === (name === "Cheese" ? "Cheddar" : name));
    if (
      !Array.isArray(b.items) ||
      b.items.length > 16 ||
      !b.items.every(find) ||
      typeof b.bag !== "boolean" ||
      typeof b.open !== "boolean" ||
      typeof b.beerOpen !== "boolean" ||
      !Number.isSafeInteger(b.wetCrossings ?? 0) ||
      (b.wetCrossings ?? 0) < 0 ||
      (b.wetCrossings ?? 0) > 3600 ||
      !Array.isArray(b.asks) ||
      b.asks.length > 4 ||
      new Set(b.asks).size !== b.asks.length ||
      ms < 8000 ||
      !Number.isInteger(minutes) ||
      minutes < 0 ||
      minutes > 2 ||
      !remainingSeconds(ms / 1000, minutes)
    )
      return bad();
    const wanted = JSON.parse(attempt.wanted).map(find);
    if (
      (b.tip != null && !wanted.some((p) => p.family === b.tip)) ||
      !b.asks.every((family) =>
        wanted.some((p) => p.hint && p.family === family),
      )
    )
      return bad();
    const result = review(wanted, b.items.map(find), ms / 1000, b);
    const saved = await db(
      "UPDATE attempts SET finished=?,points=?,ms=? WHERE id=? AND finished IS NULL RETURNING id",
      now,
      result.win ? result.score : null,
      ms,
      b.id,
    ).first();
    if (!saved) return bad();
    const global = result.win
      ? (await globalBoard()).find((r) => r.mine)
      : null;
    return reply({
      global,
      challenge: result.win ? "/challenge/" + attempt.id : null,
      bonus: result.bonus,
      ms,
      points: result.win ? result.score : null,
      nickname: user.nickname,
    });
  },
};
