import { randomNickname, validateNickname } from "./nickname.js";
import { localRivals, practiceRows } from "./rivals.js";
import { goods } from "./market-data.js";
class NicknameError extends Error {}

export function scoreboard(ui, format, read, save) {
  const online = /^https?:$/.test(location.protocol);
  const table = document.createElement("dialog");
  table.id = "rankings";
  table.innerHTML =
    '<section><small></small><h2>Leaderboard</h2><nav></nav><div class="scores"></div><button>Back</button></section>';
  document.body.append(table);
  const close = table.querySelector("button");
  close.onclick = () => table.close();
  const buttons = [];
  // Only cache the public display name here. The private player ID stays
  // in the HttpOnly cookie. A local score keeps the name used on that run.
  const cached = read("nickname", "");
  let current = 8,
    display = 8,
    identity = validateNickname(cached) ? "" : cached.trim(),
    publicIdentity = "",
    run = null,
    started = null,
    revision = 0;
  const api = async (path, data) => {
    const response = await fetch("/api/" + path, {
      signal: AbortSignal.timeout(4200),
      ...(data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    });
    if (
      path === "list" &&
      (response.status === 409 || response.status === 400)
    ) {
      const body = await response.json().catch(() => null);
      if (body?.error) throw new NicknameError(body.error);
      if (response.status === 409)
        throw new NicknameError("That nickname is taken. Try another one.");
    }
    if (!response.ok) throw Error("Score service unavailable");
    return response.json();
  };
  function local(size) {
    return read("scores" + size, []);
  }
  function draw(rows, hosted, rivals) {
    if (!hosted && rows.length < 5) {
      const key = "rivals" + display;
      const targets = read(key, null) ?? localRivals(display);
      save(key, targets);
      rivals = practiceRows(display, targets.slice(0, 5 - rows.length));
    }
    table.querySelector("small").textContent =
      (hosted ? "Public" : "This browser") + "  /  " + display + " items";
    const host = table.querySelector(".scores");
    host.replaceChildren();

    rows.forEach((s, i) => {
      const row = document.createElement("div");
      for (const value of [
        i + 1,
        s.nickname,
        format(s.ms / 1000),
        s.points + " pts",
      ]) {
        const el = document.createElement("span");
        el.textContent = value;
        row.append(el);
      }
      if (s.nickname === (hosted ? publicIdentity : identity))
        row.className = "mine";
      host.append(row);
    });
    if (rivals?.length) {
      const heading = document.createElement("small");
      heading.textContent = "Practice rivals · Computer scores";
      host.append(heading);
      rivals.forEach(({ nickname, ms, points }) => {
        const row = document.createElement("div");
        row.className = "rival";
        for (const t of ["◆", nickname, format(ms / 1000), points + " pts"]) {
          const el = document.createElement("span");
          el.textContent = t;
          row.append(el);
        }
        host.append(row);
      });
    }
  }
  async function show(n) {
    display = n;
    for (const b of buttons) b.classList.toggle("chosen", +b.value === n);
    if (!table.open) table.showModal();
    draw(local(n), false);
    if (online)
      try {
        const { rows, rivals } = await api("board?size=" + n);
        if (display === n) draw(rows, true, rivals);
      } catch {}
  }
  for (let n = 8; n <= 12; n++) {
    const button = document.createElement("button");
    button.value = n;
    button.textContent = n + " items";
    button.onclick = () => show(n);
    buttons.push(button);
    table.querySelector("nav").append(button);
  }
  function link(where) {
    const b = document.createElement("button");
    b.className = "records";
    b.textContent = "Leaderboard";
    b.onclick = () => show(current);
    where.insertAdjacentElement("afterend", b);
    return b;
  }
  const home = link(ui.best),
    end = link(ui.again);
  function remember(name, hosted) {
    identity = name;
    if (hosted) publicIdentity = name;
    save("nickname", name);
    home.textContent =
      name + (hosted ? "  ·  Public scores" : "  ·  Local scores");
  }
  async function prepare(list, nickname) {
    if (nickname !== undefined) {
      const error = validateNickname(nickname);
      if (error) throw new NicknameError(error);
      nickname = nickname.trim();
    }
    run = null;
    publicIdentity = "";
    current = list.length;
    revision++;
    if (online) {
      try {
        const r = await api("list", { nickname });
        const serverList = r.items.map((name) =>
          goods.find((p) => p.name === name),
        );
        if (r.id && r.nickname && serverList.every(Boolean)) {
          run = r.id;
          current = serverList.length;
          remember(r.nickname, true);
          return serverList;
        }
      } catch (error) {
        // Let the player pick another name after a server rejection.
        if (error instanceof NicknameError) throw error;
      }
    }
    remember(nickname || identity || randomNickname(), false);
    return list;
  }
  function start(retry, n) {
    current = n;
    if (retry) run = null;
    started = run ? api("start", { id: run }).catch(() => null) : null;
  }
  async function finish(result, seconds, items, options) {
    const stamp = revision;
    end.textContent = "Leaderboard";
    if (result.win) {
      const scores = [
        ...local(current),
        {
          nickname: identity || "You",
          points: result.score,
          ms: Math.round(seconds * 1000),
        },
      ];
      save(
        "scores" + current,
        scores.sort((a, b) => b.points - a.points || a.ms - b.ms).slice(0, 20),
      );
      end.textContent = "Local scores";
    }
    const id = run;
    if (!id || !(await started)) return;
    try {
      const data = await api("finish", {
        id,
        items: items.map((p) => p.name),
        ...options,
      });
      if (stamp === revision && data.points !== null)
        end.textContent =
          "Public · " + data.points + " pts · " + format(data.ms / 1000) + " ↗";
    } catch {}
  }
  return {
    timeout(){ end.textContent="Leaderboard"; run=null; },
    prepare,
    start,
    finish,
    get nickname() {
      return identity;
    },
  };
}
