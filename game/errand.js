import { numberChoice } from "./numbered-choices.js";
import { runPicker } from "./run-picker.js";
import { runs, runSession, runForSize } from "./difficulty.js";
import { directionsFor, canAskSunny } from "./tips.js";
import {results} from "./results.js";
import { remainingSeconds } from "./clock.js";
import { approachLane } from "./checkout.js";
import { warning as wetFloorWarning } from "./wet-floor.js";
import { pointFeed, shoppingPoints, signed, settlement } from "./point-feed.js";
import {assignment,chooseReaction,greetings,nextButcherLine} from "./reactions.js";
import {makeGroundCues,routeColors,routeSymbols,cueRange} from "./ground-cues.js";
import {makePressure} from "./pressure.js";
import {basketPointer} from "./basket-look.js";
import {randomNickname} from "./nickname.js";
import { scoreboard } from "./board.js";
import * as T from "three";
import {
  counters,
  lanes,
  entry,
  makeList,
  review,
  money, textCost, tipCost,
  label, productName, basketPoints,
  free,
} from "./market-data.js";
import { radar } from "./paths.js";

// These belong to the run, independent of the current number of groceries.
export function makeRunPrompts(random = Math.random) {
  let picked = false, leon = null, metJoy = false, until = 0, reorder = false;
  function welcome(now) {
    until = now + 4200;
    reorder = false;
    return (leon = nextButcherLine());
  }
  return {
    cancelCut() { reorder = true; },
    order(now) {
      // The first selection belongs to the existing conversation.
      if (leon && !reorder) return;
      return welcome(now);
    },
    get butcherLine() { return leon?.text; },
    pickedUp() { picked = true; },
    get approach() { return picked ? "" : "Walk up to a display"; },
    speaking(now) { return now < until; },
    greet(now, pos, yaw, pitch, lane, butcher, busy) {
      const dx = butcher.x - pos.x, dz = butcher.z - pos.z;
      const dy = 1.62 - pos.y;
      const distance = Math.hypot(dx, dy, dz);
      // A little hysteresis avoids replaying lines on the edge of the range.
      if (distance > 4.65) leon = null;
      if (busy || now < until) return;
      if (lane && !metJoy) {
        metJoy = true;
        until = now + 2500;
        const k = random() < 0.5 ? 0 : 1;
        return { speaker: 1, voice: 10 + k, text: greetings[1 + k], name: "Joy" };
      }
      if (leon || pos.z <= 0) return;
      const toward = dy * Math.sin(pitch) -
        (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * Math.cos(pitch);
      if (distance > 4 || toward < 0.94 * distance) return;
      return welcome(now);
    },
  };
}

export function errand({
  renderer,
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
  let facingSunny = false;
  let tip = null, tipReminded = false;
  let prompts=makeRunPrompts();
  let wetCrossings=0, extraMinutes=0, fastPick=false, elapsed=0;
  const timeLeft = seconds => remainingSeconds(seconds,extraMinutes);
  function collectMinute(){
    if (extraMinutes>=2) return;
    extraMinutes++;
    points.show("Time bonus", "+1 MIN");
    fx()?.minutePickup();
  }
  function expire(){
    finishRun();
    clearTimeout(replyTimer);
    clearTimeout(noticeTimer);
    ui.message.hidden=true;
    displays.shoppers.captions.clear();
    points.clear();
    fx()?.stopSpeech();
    fx()?.gameOver();
    ui.picture.classList.add("wrong","closeup");
    ui.outcome.textContent="Unranked   /   Time limit";
    ui.verdict.textContent="Time’s up!";
    ui.quote.textContent="“Babe, I’ve already ordered dinner.”";
    ui.receipt.textContent=contents().length+" in your basket. Pay before the clock runs out. Look for +1 MIN badges in the aisles.";
    resultScreen.reset();
    board.timeout();
    showScore();
  }
  ui.list.innerHTML =
    '<div id="count"></div><div id="tasks"></div><div id="earned"></div>';
  const [count, tasks, earned] = ui.list.children;
  const points = pointFeed(ui.message);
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
  const session = runSession();
  const sharedSize = Number(ui.challenge.dataset.size);
  let selected = runForSize(sharedSize) ?? runs[0];
  const chooseSize = () => selected.sizes.includes(sharedSize) && location.pathname.startsWith("/challenge/")
    ? sharedSize : session.size(selected);
  let history = read("history", []),
    list = makeList(history, Math.random, chooseSize()),
    remaining = list;
  let slots = Array(16).fill(null),
    hand = null,
    open = false, beerOpen=false,beerTexted=false,
    asked = new Set(),
    focus = null,
    lane, closedLane,
    station;
  let routeX, routeZ, routedList;
  let lastGuide = 0,
    down = false,
    hover,
    noticeTimer, replyTimer,
    nextReminder=0;
  const cursor = basketPointer(),
    dot = new T.Vector2(),
    rim = new T.Vector2(),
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
    const total = shoppingPoints(basketPoints(list, contents()), asked, tip) - wetCrossings * 10;
    earned.classList.toggle("negative", total < 0);
    earned.innerHTML =
      "<span>" + n + " in basket</span> <strong>" + signed(total) + " pts</strong>";
    lastGuide = -1000;
  }
  let listNumber = read("listNumber",0);
  let request=assignment(listNumber);
  function brief() {
    ui.brief.innerHTML =
      "“"+request.text+"”<div>" +
      list.map(label).join(" · ") +
      "</div>";
    ui.best.textContent = best()
      ? "Best for " + list.length + " items  ·  " + format(best())
      : "";
  }
  const board = scoreboard(ui, format, read, save);
  const resultScreen=results(ui,board);
  brief();
  ui.nickname.value = board.nickname || randomNickname();
  runPicker(ui, selected, (run) => {
    selected = run;
    list = makeList(history, Math.random, chooseSize());
    brief();
  });
  ui.shuffle.onclick=()=>{
    let name;
    do {name=randomNickname()} while (name===ui.nickname.value);
    ui.nickname.value=name;
    ui.nameError.hidden=true;
  };
  ui.nickname.oninput=()=>ui.nameError.hidden=true;
  async function prepare() {
    list = await board.prepare(list, ui.nickname.value, list.length);
    ui.nickname.value=board.nickname;
    request=assignment(listNumber++);
    save("listNumber",listNumber);
    brief();
  }
  function reset(retry) {
    board.start(retry, list.length);
    if (!retry) {
      session.start(selected);
      history = [
        ...history,
        list.map(({ family, name }) => ({ family, name })),
      ].slice(-4);
      save("history", history);
    }
    displays.reset();
    lane = closedLane = null;
    displays.staff.startShift();
    ui.guide.textContent = "Checkout · Lane 0" + displays.staff.openLane.number;
    wetCrossings=extraMinutes=elapsed=0;
    fastPick=false;
    displays.wet.reset();
    displays.bonuses.reset(displays.wet.center);
    displays.shoppers.reset();
    prompts=makeRunPrompts();
    slots.fill(null);
    hand = hover = focus = station = null;
    asked.clear();
    tip = null;
    tipReminded = false;
    facingSunny = false;
    ui.prompt.classList.remove("sunny");
    points.clear();
    down = open = beerOpen = beerTexted = false;
    pressure=makePressure();nextReminder=0;delete ui.clock.dataset.pace;

    displays.highlight(null);
    ui.guide.hidden = true;
    for(const door of displays.doors) door.reset();
    pos.set(entry[0], 1.604, entry[1]);
    clearTimeout(noticeTimer);
    clearTimeout(replyTimer);
    goal();
  }
  function next() {
    resultScreen.next();
    list = makeList(history, Math.random, chooseSize());
    brief();
  }
  function notify(text, clerkPhoto, reminder = false) {
    ui.message.querySelector("small").textContent = reminder ? "Pro tip" : clerkPhoto ? "Sunny · Holy Foods" : "Wife";
    ui.message.querySelector(".clerkPhoto")?.remove();
    ui.message.querySelector("i").hidden = !!clerkPhoto;
    if (clerkPhoto) ui.message.prepend(clerkPhoto.cloneNode());

    ui.messageText.textContent = text;
    if (reminder) {
      const shortcut = document.createElement("kbd");
      shortcut.textContent = "T";
      ui.messageText.append(shortcut, " for directions to one item.");
    }
    ui.message.hidden = false;
    ui.message.animate([{opacity:0,translate:"-50% -18px"},{opacity:1,translate:"-50% 0"}],{duration:225});
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (ui.message.hidden = true), reminder ? 6800 : clerkPhoto ? 13600 : 3550);
    if (reminder) return;
    if (clerkPhoto) fx()?.sunnyTip();
    else fx()?.ping();
  }
  const questions={
    Cheese:"Which cheese did you want?",
    Apples:"Which apples? I forgot.",
    Steak:"Which meat again, babe?",
    Bread:"Which bread did you want?"
  };
  const reply=(p)=>p.name+"! "+p.hint;
  // Keep the two contacts separate. Reusing the loaded portrait also
  // avoids a blank first frame when switching straight from a clerk tip.
  const wifePhoto = ui.incoming.querySelector("i").cloneNode(true);
  function openThread(name, photo, key) {
    dialog("phone", "00:00", name, "", "Back to store", "", play);
    ui.dialog.dataset.contact = key === "T" ? "clerk" : "wife";
    ui.no.hidden = true;
    ui.heading.prepend(photo);
    const thread = document.createElement("span");
    thread.className = "thread";
    ui.desc.append(thread);
    const bubble = (message, kind = "received") => {
      const row = document.createElement("span");
      row.className = kind;
      row.textContent = message;
      thread.append(row);
    };
    return {thread, bubble};
  }
  function clerkPortrait() {
    const photo = document.createElement("img");
    photo.className = "clerkPhoto";
    photo.src = displays.shoppers.worker.contactPhoto(renderer);
    photo.alt = "";
    return photo;
  }
  function tips() {
    if (!facingSunny) return;
    fx()?.tone(444, 636);
    const photo = clerkPortrait();
    const {bubble} = openThread("Sunny · Holy Foods", photo, "T");
    if (tip) {
      bubble("Where can I find " + label(tip).toLowerCase() + "?", "sent");
      bubble(directionsFor(tip));
      return;
    }
    if (!remaining.length) {
      bubble("You’ve got everything! Look for the green checkout light.");
      return;
    }
    bubble("Need a hand? Pick one item and I’ll tell you where to look.");
    const note = document.createElement("span");
    note.className = "phoneNote";
    note.textContent = "One tip per run  ·  −" + tipCost + " pts";
    const choices = document.createElement("span");
    choices.className = "tipChoices";
    ui.desc.append(note, choices);
    for (const [index, item] of remaining.entries()) {
      const button = document.createElement("button");
      button.type = "button";
      numberChoice(button, index + 1);
      button.textContent = label(item);
      button.onclick = () => {
        if (tip || ui.dialog.hidden || !choices.isConnected) return;
        tip = item;
        choices.remove();
        play();
        goal();
        clearTimeout(replyTimer);
        notify(directionsFor(item), photo);
        points.show("Clerk tip · " + label(item), -tipCost);
      };
      choices.append(button);
    }
  }
  function phone() {
    const {thread, bubble} = openThread("Wife", wifePhoto, "F");
    bubble(request.text,"received");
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
    for (const [index, p] of options.entries()) {
      const button=document.createElement("button");
      numberChoice(button, index + 1);
      button.className="ask";
      button.dataset.topic=p.family;
      button.innerHTML=questions[p.family]+"<span>−"+textCost(p.family)+" pts</span>";
      button.onclick=()=>{
        if(asked.has(p)||ui.dialog.hidden||!thread.isConnected)return;
        asked.add(p);
        play();
        goal();
        points.show("Text · " + (p.family === "Steak" ? "Meat" : p.family), -textCost(p.family));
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
    displays.shoppers.captions.clear();
    const seconds = finishRun();
    if (!timeLeft(seconds)) return expire();
    const penalties={asks:questionsSent,tip:tip?.family,open,beerOpen,bag,wetCrossings,extraMinutes};
    const r = review(list, contents(), seconds, penalties);
    fx()?.finishMusic(r);
    const {paid, home} = settlement(r);
    points.stage(paid, 4);
    const pending = board.finish(r, seconds, contents(), penalties);
    const size = list.length;
    const pb = r.win && (!best() || seconds < best());
    // The rank, time bonus and personal record must all use the same clock.
    if (r.win) pending.then(data => {
      const time = data?.ms != null ? data.ms / 1000 : seconds;
      const previous = read("best" + size, null);
      if (!previous || time < previous) save("best" + size, time);
    });
    ui.picture.classList.toggle("wrong", !r.win);
    ui.picture.classList.add("closeup");
    ui.outcome.textContent = r.win
      ? (pb ? "Personal best" : "Approved") + "  /  " + list.length + " items"
      : "Unranked   /   " + r.score + " points";
    ui.verdict.textContent = r.win ? r.score + " points" : "Game over";
    const reaction=chooseReaction(r,seconds,read("lastReaction",-1));
    save("lastReaction",reaction.voice);
    ui.quote.textContent="“"+reaction.text+"”";
    const rows = [
      ["Basket", r.items],
      ["Time bonus", r.bonus],
      ...r.surprises,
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
    resultScreen.reset();
    if(r.win) resultScreen.win(r,size,pending,seconds,format,best);
    const reveal=r.wrong[0]?.[0] ?? r.extra[0] ?? contents().find(p=>p.kind==="bread") ?? contents().at(-1);
    displays.kitchen.start(contents(),reveal,bag,fx(),()=> {
      points.clear();
      showScore();
      if(r.win)fx()?.tone(352,704,0.38);
      else fx()?.gameOver();
    },reaction,()=>{
      const charges = home.slice(0, home.length - r.surprises.length);
      points.stage(charges);
      for (const gift of r.surprises) points.show(...gift, 4);
    });
  }
  function payment(bag) {
    const total=money(contents().reduce((s,p)=>s+p.cents,0));
    const id=contents().some(p=>["beer","wine"].includes(p.kind));
    if (id) displays.shoppers.say("Honey, you’re so young!", displays.staff.positions[1], 2300);
    dialog("pay","Lane 0"+lane.number,id?"ID checked ✓":"All set?",
      contents().length+(contents().length===1?" item  ·  ":" items  ·  ")+(bag?"Reusable bag":"Paper bag  −1 pt")+
      (remaining.length?" · "+remaining.length+" still on the list":""),
      "Pay  "+total,"Change bag",()=>finish(bag),atRegister);
    ui.dialog.dataset.screen="payment";
    ui.yes.animate([{opacity:.55},{opacity:1}],{duration:200});
  }
  function atRegister() {
    fx()?.tone(1320, 1320, 0.21);
    const cashier = displays.staff.positions[1];
    if (!displays.shoppers.captions.active(cashier))
      displays.shoppers.say("Hey honey, your wife must be hungry, huh?", cashier);
    dialog(
      "pay",
      "Lane 0" +
        lane.number +
        "   /   " +
        money(contents().reduce((s, p) => s + p.cents, 0)),
      "Need a bag?",
      remaining.length
        ? "You still have " +
            remaining.length +
            " on the list. Escape to keep shopping."
        : "Everything on the list is in your basket.",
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
      prompts.pickedUp();
      displays.lift(p);
      if (p.kind === "meat") displays.staff.wrap(p);
    }
    if(["beer","wine"].includes(p.kind)&&!beerTexted){
      beerTexted=true;
      notify("Baby, why are you taking so long?");
    }
    hover = null;
    cursor.transfer();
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
    const before = basketPoints(list, contents());
    slots[idx] = p;
    const gain = basketPoints(list, contents()) - before;
    if (gain) points.show("Packed · " + productName(p), gain);
    hand = null;
    cursor.transfer();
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
    goal();
    if (!gain) return;
    fx()?.tone(698, 698, 0.2, 0.031, 0.18);
    fx()?.tone(1046, 1046, 0.24, 0.026, 0.26);
    if(!fastPick && elapsed<=35 && list.length-remaining.length>=3){
      fastPick=true;
      points.show("3 picks in 35s","Quick hands");
      fx()?.tone(1046,1568,.3,.04,.32);
    }
    earned.animate([{ color: "#d6ff4b", opacity: 0.45 }, { opacity: 1 }], {
      duration: 420,
    });
  }
  function control() {
    if (down) {
      if (hand) stow();
      else if (hover) {
        const p = hover;
        const before = basketPoints(list, contents());
        slots[slots.indexOf(p)] = null;
        const loss = basketPoints(list, contents()) - before;
        if (loss) points.show("Removed · " + productName(p), loss);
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
    if (closedLane) return;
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
      const greeting = prompts.order(performance.now());
      if (greeting) speakGreeting(greeting);
      else if (!displays.shoppers.captions.active(displays.staff.positions[0]))
        displays.shoppers.say(prompts.butcherLine, displays.staff.positions[0], 4200);
      dialog(
        "meat",
        "Butcher counter",
        p.name + "?",
        "Fresh cut · Wrapped to order",
        "Wrap it  ·  " + money(p.cents),
        "Another cut",
        () => {
          take(p, true);
          play();
        },
        () => {
          prompts.cancelCut();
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
    return cursor.move(dx, dy, rim.x, rim.y, performance.now());
  }
  function leaveBasket() {
    down = false;
    hover = null;
    displays.highlight(null);
  }
  const lookDirection = new T.Vector3();
  const clamp = T.MathUtils.clamp;
  function inspect(yaw, pitch) {
    const vx = -Math.sin(yaw),
      vz = -Math.cos(yaw);
    const bay = approachLane(lanes, pos, vz);
    lane = bay === displays.staff.openLane ? bay : null;
    closedLane = lane ? null : bay;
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
    return activeDoor() && displays.doors.find(door=>door.kind===station.kind)?.clear;
  }
  function wetWarning() {
    if(wetCrossings)return;
    wetCrossings=1;
    points.show("Wet floor", -10);
    goal();
    displays.shoppers.say?.(wetFloorWarning,displays.shoppers.worker.person);
    fx()?.speak(46,wetFloorWarning,1);
  }
  function speakGreeting(greeting) {
    if (greeting.speaker === 0) displays.staff.greetButcher(performance.now());
    displays.shoppers.say(greeting.text, displays.staff.positions[greeting.speaker],
      greeting.speaker === 0 ? 4200 : 2500);
    if (greeting.speaker === 1) fx()?.cashier(greeting.text, greeting.voice);
    else fx()?.speak(greeting.voice, greeting.text, greeting.speaker);
  }
  function pressureTick(seconds,shopping) {
    elapsed=seconds;
    fx()?.tense(timeLeft(seconds)<60);
    const pace=pressure(seconds,list.length-remaining.length,list.length,timeLeft(seconds));
    if(pace.stage)ui.clock.dataset.pace=pace.stage;
    else delete ui.clock.dataset.pace;
    if(pace.breath && !fx()?.speaking && ui.message.hidden)fx()?.exhale();
    if(pace.tick)fx()?.ticking(pace.stage,pace.beat);
    // Use the live countdown, including extensions. A covered HUD defers
    // the reminder until shopping resumes, without interrupting a reply.
    if (!tipReminded && !tip && shopping && remaining.length &&
        timeLeft(seconds) <= 150 && ui.message.hidden) {
      tipReminded = true;
      notify("Find Sunny from Holy Foods and press ", clerkPortrait(), true);
    }
    if(shopping && pace.remind && seconds>=nextReminder && ui.message.hidden){
      notify(nextReminder===0?"Babe, how’s the list coming along?":"Baby, why are you taking so long? I’m starving.");
      nextReminder=seconds+55;
    }
  }
  function update(dt, now, yaw, pitch, isDown, seconds) {
    for(const door of displays.doors) door.update(dt,door.kind==="beer"?beerOpen:open);
    if (isDown && !down) cursor.reset(now);
    down = isDown;
    hover = null;

    inspect(yaw, pitch);
    const audio = fx();
    const occupied = !ui.message.hidden || down || audio?.speaking;
    const greeting = prompts.greet(now, pos, yaw, pitch, lane, displays.staff.positions[0],
      occupied || displays.shoppers.captions.active());
    if (greeting) speakGreeting(greeting);
    const staffSpeaking = prompts.speaking(now);
    displays.shoppers.update(dt, pos, audio, occupied || staffSpeaking);
    const locked = chilled(station) && !doorClear();
    if (!down || hand) displays.highlight(!down && !hand && !locked ? focus : null);
    cues.group.visible=!down && (remaining.length>0 || !lane);
    ui.guide.hidden = down || remaining.length > 0 || !!lane || !!closedLane;
    if (now - lastGuide > 65) {
      // Rotating the map doesn't change any walking distances. Reuse
      // the route until the player moves or the outstanding list changes.
      const reuse = pos.x === routeX && pos.z === routeZ && routedList === remaining;
      const paths = radar(ui, [pos.x, pos.z], yaw, remaining, displays.staff.openLane,
        reuse ? routes : undefined);
      if (!reuse) {
        routes = paths.filter(r => r.distance < cueRange);
        routeX = pos.x;
        routeZ = pos.z;
        routedList = remaining;
      }
      // The exact list entry follows its route even when several products
      // share the same department or the nearest three change while running.
      for(let i=0;i<list.length;i++){
        const dot=tasks.children[i].firstElementChild;
        const rank=routes.findIndex(r=>r.item===list[i]);
        const next=rank<0?"":routeSymbols[rank];
        if((dot.dataset.route??"")===next)continue;
        if(next){
          dot.dataset.route=next;
          dot.style.setProperty("--route-color",routeColors[rank]);
          dot.setAttribute("aria-label","Nearby · "+["circle","diamond","triangle"][rank]+" floor marker");
        }else{
          delete dot.dataset.route;
          dot.style.removeProperty("--route-color");
          dot.removeAttribute("aria-label");
        }
      }
      lastGuide = now;
    }
    if(cues.group.visible)cues.update(pos,yaw,routes,now,camera);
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
    if (down) {
      basket.updateWorldMatrix(true, true);
      hands.updateMatrixWorld();
      // Project the same plane as the 4×4 slots, just inside the lattice.
      // Measure the live size so relative mouse motion stays one-to-one
      // when the basket changes size or the viewport is resized.
      const project = (x, z) => projected.set(x, 0.153, z)
        .applyMatrix4(basket.matrixWorld).project(hands);
      const left = project(-0.19, 0).x;
      const top = project(0, -0.13).y;
      rim.set(Math.max(1, (project(0.19, 0).x - left) * innerWidth / 4),
        Math.max(1, (top - project(0, 0.13).y) * innerHeight / 4));
      project(cursor.x * 0.19, cursor.y * 0.13);
      dot.set(projected.x * innerWidth / 2, -projected.y * innerHeight / 2);
    }
    if (down && !hand) {
      let min = innerHeight * 0.061;
      for (const p of contents()) {
        const m = p.model;
        m.getWorldPosition(projected).project(hands);
        const delta = Math.hypot(
          (projected.x * innerWidth) / 2 - dot.x,
          (-projected.y * innerHeight) / 2 - dot.y,
        );
        if (delta < min) {
          hover = p;
          min = delta;
        }
      }
      displays.highlight(hover, basket);
      prompt = hover
        ? "<kbd>E</kbd> Take " + productName(hover) + " out"
        : "Move past the rim to look up";
    } else if (down) prompt = "<kbd>E</kbd> Put " + productName(hand) + " in basket";
    else if (hand)
      prompt =
        "↓ Look down to stow " +
        productName(hand) +
        (station?.id === hand.station
          ? locked
            ? " · R Open"
            : "<kbd>E</kbd> Return"
          : "");
    else if (closedLane)
      prompt = "Lane 0" + closedLane.number + " closed · Use lane 0" + displays.staff.openLane.number;
    else if (lane)
      prompt = contents().length
        ? "<kbd>E</kbd> Check out · Lane 0" + lane.number
        : "Basket empty";
    else if (locked)
      prompt = activeDoor() ? "Opening…" : "<kbd>R</kbd> Open "+(station.kind==="beer"?"cooler":"freezer");
    else if (focus)
      prompt = slots.includes(focus)
        ? productName(focus) + " in basket"
        : !slots.includes(null)
          ? "Basket full"
          : "<kbd>E</kbd> " +
            (focus.kind === "meat" ? "Order " : "") +
            productName(focus) +
            " · " +
            money(focus.cents);
    else if (station) prompt = "Aim at an item";
    else prompt = prompts.approach;
    if (!down && !locked && chilled(station))
      prompt += " <kbd>R</kbd> Close";
    ui.cross.classList.toggle("inBasket", down);
    ui.cross.style.translate = down ? dot.x + "px " + dot.y + "px" : "0 0";
    ui.cross.classList.toggle("target", !!(down?hover:!closedLane && (focus || lane)));
    facingSunny = !down && canAskSunny(pos, displays.shoppers.worker.person.position, yaw, pitch);
    ui.prompt.classList.toggle("sunny", facingSunny);
    if (facingSunny) {
      const other = hand && prompt ? " · " + prompt : "";
      return "<kbd>T</kbd> Ask for tips" + other;
    }
    return prompt;
  }
  return {
    timeLeft, collectMinute, expire, pressureTick,
    get wetCrossings(){return wetCrossings;},
    wetWarning,
    get request(){return request;},
    hideCues(){cues.group.visible=false;},
    get focus() {
      return focus;
    },
    reset,
    prepare,
    next,
    phone,
    tips,
    control,
    freezer,
    aim,
    leaveBasket,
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
