import { metadata } from "../game/preview.js";
import { validateNickname } from "../game/nickname.js";
import { scoreCard } from "./card.js";

export async function challenge(req, env, db) {
  const u = new URL(req.url);
  const match = /^\/challenge\/([a-f0-9-]{36})(\.png)?$/.exec(u.pathname);
  const missing = () =>
    new Response('Challenge unavailable. <a href="/">Play Grocery Runner</a>', {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  if (!match || !["GET", "HEAD"].includes(req.method)) return missing();
  const [, id, image] = match;
  const row = await db(
    `SELECT c.nickname,a.points,a.size FROM challenges c JOIN attempts a ON a.id=c.attempt
    WHERE a.id=? AND a.points IS NOT NULL AND a.finished IS NOT NULL`,
    id,
  ).first();
  if (!row || validateNickname(row.nickname) || !Number.isInteger(row.points))
    return missing();
  if (image) {
    const headers = {
      "Content-Type": "image/png",
      "Cache-Control": "public,max-age=31536000,immutable",
      "X-Content-Type-Options": "nosniff",
    };
    return new Response(
      req.method === "HEAD" ? null : await scoreCard(row, env, u.href),
      { headers },
    );
  }
  // Serve the game itself, with the target already in the first HTML response.
  // Unfurlers and mobile visitors should never need to fetch the 3D bundle.
  const template = await env.ASSETS.fetch(new URL("/", u));
  if (!template.ok) return new Response("Game unavailable", { status: 503 });
  const html = (await template.text())
    .replace(
      /<title>.*?<\/title>/,
      `<title>${row.nickname} scored ${row.points} · Beat me at Grocery Runner</title>`,
    )
    .replace(/<!-- preview -->[\s\S]*?<!-- end preview -->/, () =>
      metadata(u.origin, { ...row, id }),
    )
    .replace(
      'id="challenge" hidden',
      `id="challenge" data-size="${row.size}" data-points="${row.points}" data-name="${row.nickname}"`,
    )
    .replace(
      "<!-- target -->",
      `<span>Beat <b>${row.nickname}</b> · ${row.size} items</span><strong>${row.points} pts</strong>`,
    );
  return new Response(req.method === "HEAD" ? null : html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
