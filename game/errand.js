import {makeGroundCues} from "./ground-cues.js";
import {makePressure} from "./pressure.js";
import {inBasket} from "./basket-look.js";
import {randomNickname} from "./nickname.js";
import { scoreboard } from "./board.js";
import * as T from "three";
import {
  counters,
  lanes,
  entry,
  makeList,
  review,
  money, textCost,
  label,
  free,
} from "./market-data.js";
import { radar } from "./paths.js";

export function errand({
  ui,
  world,
  camera,
  displays,
  basket,
  hands,
  held,
  motion,
  pos,
  dialog,
  play,
  finishRun, showScore,
  fx,
  format,
}) {
  document.body.classList.add("market");
  document.title = "Grocery Runner · Market run";
  ui.shop.setAttribute("aria-label", "Holy Foods supermarket");
  ui.hud.insertAdjacentHTML("beforeend",'<canvas id="radar" width="320" height="320"></canvas>');
  ui.radar=document.getElementById("radar");
  const cues=makeGroundCues(world);
  cues.group.visible=false;
  let routes=[],pressure=makePressure();
  ui.list.innerHTML =
    '<div id="count"></div><div id="tasks"></div><div id="earned"></div>';
  const [count, tasks, earned] = ui.list.children;
  ui.guide.innerHTML = "Head to checkout";
  ui.course.textContent = "02   /   The market run";
  const key = "grocery-runner:market:2";
  const read = (k, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key + k)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const save = (k, v) => {
    try {
      localStorage.setItem(key + k, JSON.stringify(v));
    } catch {}
  };
  let history = read("history", []),
    list = makeList(history),
    remaining = list;
  let slots = Array(16).fill(null),
    hand = null,
    open = false, beerOpen=false,beerTexted=false,
    asked = new Set(),
    focus = null,
    lane,
    station;
  let lastGuide = 0,
    down = false,
    hover,
    noticeTimer, replyTimer,
    nextReminder=0;
  const cursor = new T.Vector2(),
    projected = new T.Vector3();
  const shadows = slots.map((_, i) => {
    const spot = new T.Mesh(
      new T.CircleGeometry(0.032, 24),
      new T.MeshBasicMaterial({
        color: 0x00190a,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(
      ((i % 4) - 1.5) * 0.094,
      0.126,
      (Math.floor(i / 4) - 1.5) * 0.068,
    );
    basket.add(spot);
    return spot;
  });
  const contents = () => slots.filter(Boolean);
  const complete = (p) => contents().some((q) => q.family === p.family);
  function best() {
    return read("best" + list.length, null);
  }
  function goal() {
    shadows.forEach((s, i) => (s.visible = !!slots[i]));
    remaining = list.filter((p) => !complete(p));
    const n = contents().length;
    count.innerHTML =
      "<span>Shopping list</span><strong>" +
      (list.length - remaining.length) +
      " / " +
      list.length +
      "</strong>";
    tasks.innerHTML = list
      .map(
        (p) =>
          '<div class="' +
          (complete(p) ? "done" : "") +
          '"><span>' +
          (complete(p) ? "✓" : "") +
          "</span>" +
          label(p) +
          "</div>",
      )
      .join("");
    earned.innerHTML =
      "<span>" + n + " in basket</span> <strong>+" + 25 * n + " pts</strong>";
    lastGuide = -1000;
  }
  function brief() {
    ui.brief.innerHTML =
      "“Babe, don’t forget anything. I’m very hungry!”<div>" +
      list.map(label).join(" · ") +
      "</div>";
    ui.best.textContent = best()
      ? "Best for " + list.length + " items  ·  " + format(best())
      : "";
  }
  const board = scoreboard(ui, format, read, save);
  brief();
  ui.nickname.value = board.nickname || randomNickname();
  ui.shuffle.onclick=()=>{
    let name;
    do {name=randomNickname()} while (name===ui.nickname.value);
    ui.nickname.value=name;
    ui.nameError.hidden=true;
  };
  ui.nickname.oninput=()=>ui.nameError.hidden=true;
  async function prepare() {
    list = await board.prepare(list,ui.nickname.value);
    ui.nickname.value=board.nickname;
    brief();
  }
  function reset(retry) {
    board.start(retry, list.length);
    if (!retry) {
      history = [
        ...history,
        list.map(({ family, name }) => ({ family, name })),
      ].slice(-4);
      save("history", history);
    }
    displays.reset();
    displays.shoppers.reset();
    slots.fill(null);
    hand = hover = focus = station = null;
    asked.clear();
    down = open = beerOpen = beerTexted = false;
    pressure=makePressure();nextReminder=0;delete ui.clock.dataset.pace;

    displays.highlight(null);
    ui.guide.hidden = true;
    for(const door of displays.doors) door.position.y=0;
    pos.set(entry[0], 1.604, entry[1]);
    cursor.set(0, 0);
    clearTimeout(noticeTimer);
    clearTimeout(replyTimer);
    goal();
  }
  function next() {
    list = makeList(history);
    brief();
  }
  function notify(text) {
    ui.messageText.textContent = text;
    ui.message.hidden = false;
    ui.message.animate([{opacity:0,translate:"-50% -18px"},{opacity:1,translate:"-50% 0"}],{duration:225});
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (ui.message.hidden = true), 3550);
    fx()?.ping();
  }
  const questions={
    Apples:"Which apples? I forgot.",
    Steak:"Which meat again, babe?",
    Bread:"Which bread did you want?"
  };
  const reply=(p)=>p.name+"! "+p.hint;
  function phone() {
    dialog("phone", "00:00", "Wife", "", "Back to store  ·  F", "", play);
    ui.no.hidden = true;
    const thread = document.createElement("span");
    thread.className="thread";
    ui.desc.append(thread);
    ui.heading.prepend(ui.message.querySelector("i").cloneNode(true));
    const bubble = (message, kind) => {
      const row=document.createElement("span");
      row.className=kind;
      row.textContent=message;
      thread.append(row);
    };
    bubble("Babe, don’t forget anything. I’m very hungry!","received");
    bubble(list.map(label).join(" · "),"received");
    for (const p of asked) {
      bubble(questions[p.family],"sent");
      bubble(reply(p),"received");
    }
    const note=document.createElement("span");
    note.className="phoneNote";
    const options=list.filter(p=>p.hint&&!asked.has(p));
    note.textContent=options.length?"Quick replies":"All caught up";
    ui.desc.append(note);
    for(const p of options){
      const button=document.createElement("button");
      button.className="ask";
      button.dataset.topic=p.family;
      button.innerHTML=questions[p.family]+"<span>−"+textCost(p.family)+" pts</span>";
      button.onclick=()=>{
        if(asked.has(p)||!thread.isConnected)return;
        asked.add(p);
        play();
        fx()?.tone(420,830,.105,.029);
        clearTimeout(replyTimer);
        replyTimer=setTimeout(()=>notify(reply(p)),380);
      };
      ui.desc.append(button);
    }
    thread.scrollTop=thread.scrollHeight;
  }
  function finish(bag) {
    clearTimeout(replyTimer);
    const questionsSent=Array.from(asked,p=>p.family);
    const seconds = finishRun();
    const penalties={asks:questionsSent,open,beerOpen,bag};
    const r = review(list, contents(), seconds, penalties);
    board.finish(r, seconds, contents(), penalties);
    const pb = r.win && (!best() || seconds < best());
    if (pb) save("best" + list.length, seconds);
    ui.picture.classList.toggle("wrong", !r.win);
    ui.picture.classList.add("closeup");
    ui.outcome.textContent = r.win
      ? (pb ? "Personal best" : "Approved") + "  /  " + list.length + " items"
      : "Unranked   /   " + r.score + " points";
    ui.verdict.textContent = r.win ? r.score + " points" : "Game over";
    ui.quote.textContent = r.wrong.length
      ? "“You got " +
        r.wrong[0][0].name +
        ". I wanted " +
        r.wrong[0][1].name +
        "!”"
      : r.missed.length
        ? "“You forgot the " + label(r.missed[0]).toLowerCase() + "!”"
        : r.impulse.length
          ? "“I didn’t ask for " + r.impulse[0].name + "!”"
          : "“You remembered the " +
            list.find((p) => p.family === "Bread").name.toLowerCase() +
            " and the " +
            list.find((p) => p.family === "Steak").name.toLowerCase() +
            "!”";
    if(r.gifts.length)ui.quote.textContent="“Oh baby, you didn’t have to!” "+(r.wrong.length||r.missed.length||r.impulse.length?ui.quote.textContent:"");
    const rows = [
      ["Basket", r.items],
      ["Time bonus", r.bonus],
      ...r.deductions.map(([what, cost]) => [what, -cost]),
    ];
    ui.receipt.innerHTML =
      "<div><strong>" +
      format(seconds) +
      "</strong><span>Best " +
      (best() ? format(best()) : "—") +
      "</span></div>" +
      rows
        .map(
          ([t, n]) =>
            "<div><span>" +
            t +
            "</span><b>" +
            (n < 0 ? "−" : "+") +
            Math.abs(n) +
            "</b></div>",
        )
        .join("");
    ui.again.textContent = "New list   →";
    const reveal=r.wrong[0]?.[0] ?? r.extra[0] ?? contents().find(p=>p.kind==="bread") ?? contents().at(-1);
    displays.kitchen.start(contents(),reveal,bag,fx(),()=> {
      showScore();
      fx()?.tone(r.win ? 352 : 285, r.win ? 704 : 92, 0.38);
    });
  }
  function payment(bag) {
    const total=money(contents().reduce((s,p)=>s+p.cents,0));
    const id=contents().some(p=>["beer","wine"].includes(p.kind));
    dialog("pay","Joy   /   Lane 0"+lane.number,id?"ID checked ✓":"All set?",
      (id?"“Honey, you’re so young!”  ·  ":"")+contents().length+(contents().length===1?" item  ·  ":" items  ·  ")+(bag?"Reusable bag":"Paper bag  −1 pt")+
      (remaining.length?" · "+remaining.length+" still on the list":""),
      "Pay  "+total,"Change bag",()=>finish(bag),()=>atRegister(false));
    ui.dialog.dataset.screen="payment";
    ui.yes.animate([{opacity:.55},{opacity:1}],{duration:200});
  }
  function atRegister(greet=true) {
    fx()?.tone(1320, 1320, 0.21);
    if (greet && !remaining.length) fx()?.speak(7, displays.shoppers.lines[7], 1);
    dialog(
      "pay",
      "Joy   /   Lane 0" +
        lane.number +
        "   /   " +
        money(contents().reduce((s, p) => s + p.cents, 0)),
      "Need a bag?",
      remaining.length
        ? "You still have " +
            remaining.length +
            " on the list. Escape to keep shopping."
        : "“Hey honey, your wife must be hungry, huh?”",
      "I brought one",
      "I need a bag   −1 pt",
      () => payment(true),
      () => payment(false),
    );
  }
  function take(p, fromShelf) {
    displays.highlight(null);
    const m = p.model;
    if (fromShelf) {
      displays.lift(p);
      if (p.kind === "meat") displays.staff.wrap(p);
    }
    if(["beer","wine"].includes(p.kind)&&!beerTexted){
      beerTexted=true;
      notify("Baby, why are you taking so long?");
    }
    hand = p;
    motion.transfer(
      m,
      held,
      new T.Vector3(),
      new T.Quaternion().setFromEuler(
        new T.Euler(
          p.kind === "bread" ? 0.65 : p.kind === "meat" ? 0.88 : 0.12,
          -0.21,
          0.06,
        ),
      ),
      "pick",
    );
    fx()?.touch();
    goal();
  }
  function stow() {
    const idx = slots.indexOf(null);
    if (idx < 0) return;
    const p = hand;
    slots[idx] = p;
    hand = null;
    const point = new T.Vector3(
      ((idx % 4) - 1.5) * 0.094,
      0.153,
      (Math.floor(idx / 4) - 1.5) * 0.068,
    );
    const spin = new T.Quaternion().setFromEuler(
      new T.Euler(p.kind === "bread" || p.kind === "meat" || p.kind==="fish" ? 0.14 : -1.32, 0, 0),
    );
    motion.transfer(
      p.model,
      basket,
      point,
      spin,
      "drop",
      p.kind==="wine"?.144:p.kind==="flowers"?.104:p.kind==="chiller"?.175:p.kind==="fish"?.167:p.kind === "bread"
        ? p.name === "Italian"
          ? 0.118
          : 0.18
        : p.kind === "meat"
          ? 0.216
          : p.kind === "fruit"
            ? p.family === "Pear"
              ? 0.279
              : 0.34
            : 0.233,
    );
    fx()?.drop(0.17);
    fx()?.tone(698, 698, 0.2, 0.031, 0.18);
    fx()?.tone(1046, 1046, 0.24, 0.026, 0.26);
    goal();
    earned.animate([{ color: "#d6ff4b", opacity: 0.45 }, { opacity: 1 }], {
      duration: 420,
    });
  }
  function control() {
    if (down) {
      if (hand) stow();
      else if (hover) {
        const p = hover;
        slots[slots.indexOf(p)] = null;
        take(p, false);
      }
      return;
    }
    if (hand) {
      if (
        station?.id === hand.station &&
        (!chilled(station) || doorClear())
      ) {
        const item = hand;
        motion.transfer(
          item.model,
          world,
          item.home,
          item.spin,
          "return",
          1,
          () => displays.restore(item),
        );
        fx()?.touch();
        hand = null;
        goal();
      }
      return;
    }
    if (lane && contents().length) {
      atRegister();
      return;
    }
    if (
      !focus ||
      focus.away ||
      !slots.includes(null) ||
      (chilled(focus) && !doorClear())
    )
      return;
    if (focus.kind === "meat") {
      const p = focus;
      fx()?.speak(6, displays.shoppers.lines[6], 0);
      dialog(
        "meat",
        "Leon   /   Butcher",
        "How ya doing?",
        "“One " + p.name.toLowerCase() + " for the grill, young man?”",
        "Wrap it  ·  " + money(p.cents),
        "Another cut",
        () => {
          take(p, true);
          play();
        },
      );
    } else take(focus, true);
  }
  const chilled=p=>p?.kind==="frozen"||p?.kind==="beer";
  const activeDoor=()=>station?.kind==="beer"?beerOpen:open;
  function freezer() {
    if (!chilled(station) || down) return;
    if(station.kind==="beer")beerOpen=!beerOpen;
    else open = !open;
    fx()?.tone(activeDoor() ? 145 : 235, activeDoor() ? 260 : 90, 0.38, 0.038);
    fx()?.touch();
  }
  function aim(dx, dy) {
    if (!down) return false;
    cursor.x+=dx;
    cursor.y+=dy;
    if(inBasket(cursor.x,cursor.y,innerHeight))return true;
    down=false;
    hover=null;
    displays.highlight(null);
    return false;
  }
  const lookDirection = new T.Vector3();
  const clamp = T.MathUtils.clamp;
  function inspect(yaw, pitch) {
    const vx = -Math.sin(yaw),
      vz = -Math.cos(yaw);
    lane = lanes.find(
      (l) => Math.abs(pos.x - l.x) < 1.56 && pos.z > l.z-2.46 && pos.z < l.z && vz > 0.42,
    );
    station = null;
    focus = null;
    let near = 2.76;
    for (const s of counters) {
      const a = Math.sin(s.angle),
        b = Math.cos(s.angle);
      const depth = (pos.x - s.x) * a + (pos.z - s.z) * b;
      const facing = -vx * a - vz * b;
      if (depth < 0.72 || depth > 3.18 || facing < 0.34) continue;
      const t = (depth - 0.59) / facing;
      const u = (pos.x + vx * t - s.x) * b - (pos.z + vz * t - s.z) * a;
      if (t > near || Math.abs(u) > s.width / 2 + 0.135) continue;
      station = s;
      near = t;
    }
    if(hand?.kind==="fish"&&pos.distanceTo(hand.home)<2.6&&
      lookDirection.subVectors(hand.home,pos).normalize().dot(camera.getWorldDirection(projected))>.62)station=counters[hand.station];
    if (hand?.side) {
      const s = counters[hand.station];
      const inAisle = (pos.x - s.x) * hand.side > s.width / 2;
      const toItem = projected.copy(hand.home).sub(camera.position);
      const range = toItem.length();
      const facing = toItem
        .normalize()
        .dot(camera.getWorldDirection(lookDirection));
      station = inAisle && range < 2.96 && facing > 0.74 ? s : null;
    }
    if (!down && !hand) focus = displays.hit(camera);
    if (focus) station = counters[focus.station];
    if (chilled(focus) && !doorClear()) focus = null;
  }
  function doorClear() {
    return activeDoor() && displays.doors[station.kind==="beer"?1:0].position.y > 2.12;
  }
  function update(dt, now, yaw, pitch, isDown, seconds) {
    displays.shoppers.update(dt, pos, fx(), !ui.message.hidden || isDown);
    const cooler=displays.doors[1];
    cooler.position.y=T.MathUtils.damp(cooler.position.y,beerOpen?2.36:0,10,dt);
    const door = displays.doors[0];
    door.position.y = T.MathUtils.damp(
      door.position.y,
      open ? 2.36 : 0,
      10,
      dt,
    );
    const pace=pressure(seconds,list.length-remaining.length,list.length);
    if(pace.stage)ui.clock.dataset.pace=pace.stage;
    else delete ui.clock.dataset.pace;
    if(pace.tick)fx()?.ticking(pace.stage,pace.beat);
    if(pace.remind && seconds>=nextReminder && ui.message.hidden){
      notify(nextReminder===0?"Babe, how’s the list coming along?":"Baby, why are you taking so long? I’m starving.");
      nextReminder=seconds+55;
    }
    if (isDown && !down) cursor.set(0, 0);
    down = isDown;
    hover = null;

    inspect(yaw, pitch);
    const locked = chilled(station) && !doorClear();
    if (!down || hand) displays.highlight(!down && !hand && !locked ? focus : null);
    cues.group.visible=!down && (remaining.length>0 || !lane);
    ui.guide.hidden = down || remaining.length > 0 || !!lane;
    if (now - lastGuide > 65) {
      routes=radar(ui, [pos.x, pos.z], yaw, remaining);
      lastGuide = now;
    }
    if(cues.group.visible)cues.update(pos,yaw,routes,now);
    // Keep instructions clear of the projected route, including when a
    // short sightline forces a marker down toward the bottom of the view.
    const raised = ui.prompt.classList.contains("aboveCues");
    const nearPrompt = cues.group.visible && cues.group.children.some(marker=>{
      if(!marker.visible)return false;
      projected.copy(marker.position).project(camera);
      return projected.z<1 && projected.y< (raised ? -.53 : -.59)
        && projected.y> -1.04 && Math.abs(projected.x)<.38;
    });
    ui.prompt.classList.toggle("aboveCues", nearPrompt);
    let prompt = "";
    if (down && !hand) {
      basket.updateWorldMatrix(true, true);
      hands.updateMatrixWorld();
      let min = innerHeight * 0.061;
      for (const p of contents()) {
        const m = p.model;
        m.getWorldPosition(projected).project(hands);
        const delta = Math.hypot(
          (projected.x * innerWidth) / 2 - cursor.x,
          (-projected.y * innerHeight) / 2 - cursor.y,
        );
        if (delta < min) {
          hover = p;
          min = delta;
        }
      }
      displays.highlight(hover, basket);
      prompt = hover
        ? "<kbd>E</kbd> Take " + hover.name + " out"
        : "Move past the rim to look up";
    } else if (down) prompt = "<kbd>E</kbd> Put " + hand.name + " in basket";
    else if (hand)
      prompt =
        "↓ Look down to stow " +
        hand.name +
        (station?.id === hand.station
          ? locked
            ? " · R Open"
            : "<kbd>E</kbd> Return"
          : "");
    else if (lane)
      prompt = contents().length
        ? "<kbd>E</kbd> Check out · Lane 0" + lane.number
        : "Basket empty";
    else if (locked)
      prompt = activeDoor() ? "Opening…" : "<kbd>R</kbd> Open "+(station.kind==="beer"?"cooler":"freezer");
    else if (focus)
      prompt = slots.includes(focus)
        ? focus.name + " in basket"
        : !slots.includes(null)
          ? "Basket full"
          : "<kbd>E</kbd> " +
            (focus.kind === "meat" ? "Order " : "") +
            focus.name +
            " · " +
            money(focus.cents);
    else if (station) prompt = "Aim at an item";
    else if (!contents().length) prompt = "Walk up to a display";
    if (!down && !locked && chilled(station))
      prompt += " <kbd>R</kbd> Close";
    ui.cross.style.translate =
      down && !hand ? cursor.x + "px " + cursor.y + "px" : "0 0";
    ui.cross.classList.toggle("target", !!(down?hover:focus || lane));
    return prompt;
  }
  return {
    hideCues(){cues.group.visible=false;},
    get focus() {
      return focus;
    },
    reset,
    prepare,
    next,
    phone,
    control,
    freezer,
    aim,
    update,
    free,
    get lane() {
      return lane;
    },
    get hasItems() {
      return slots.some(Boolean);
    },
    get down() {
      return down;
    },
  };
}
