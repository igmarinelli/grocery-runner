import { menuPointer } from "./menu-pointer.js";
import { choiceKey, numberChoice } from "./numbered-choices.js";
import { textCost } from "./market-data.js";
import {timeLabel} from "./clock.js";
import { makeMarket } from "./market-scene.js";
import { errand } from "./errand.js";
import { makeAudio } from "./audio.js";
import * as T from "three";
import { makeOpening } from "./opening.js";
import { makeMotion } from "./motion.js";
import { makeShop } from "./scene.js";
const $ = (q) => document.querySelector(q);
const clamp = T.MathUtils.clamp;
const itemPoints = 25;
const breadText = textCost("Bread");
let audio, fx;
function enableAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  fx ??= makeAudio(audio);
  audio.resume().catch(() => {});
}
function best(value) {
  try {
    const id = "grocery-runner:bakery:2",
      prev = Number(localStorage.getItem(id));
    if (value && (!prev || value < prev))
      localStorage.setItem(id, String(value));
    return Number(localStorage.getItem(id)) || null;
  } catch {
    return null;
  }
}
const format = (t) =>
  Math.floor(Math.round(t * 100) / 6000) +
  ":" +
  ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, "0");
async function run() {
  window.loadShop?.(22,"Building the market");
  await Promise.all([
    document.fonts.load("800 16px DM"),
    document.fonts.load("italic 800 24px Race"),
  ]);
  const canvas = $("#shop");
  const {
    displays,
    renderer,
    world,
    overlay,
    camera,
    hands,
    loaves,
    basket,
    held,
    ray,
  } = await makeShop(canvas, __MARKET__ ? makeMarket : null);
  const motion = makeMotion({
    camera,
    hands,
    basket,
    world,
    held,
    renderer,
    compact: !!displays,
  });
  const ui = {};
  for (const el of document.querySelectorAll("[id]")) ui[el.id] = el;
  for (const el of document.querySelectorAll("i, #picture, #cashier")) {
    const img = new Image();
    img.src = ui.art.src;
    img.alt = "";
    el.appendChild(img);
  }
  window.loadShop?.(88,"Getting your runner ready");
  await new Promise(requestAnimationFrame);
  const opening = await makeOpening(renderer, ui, displays?.dress);
  const clock = $("#clock span");
  const menu = menuPointer(ui.dialog);
  const keys = new Set();
  let mode = "lobby",
    pitch = -0.099,
    yaw = 0,
    inHand = null,
    stored = null,
    focus = null,
    asked = false,
    start = 0,
    last = 0,
    down = false,
    air = 0,
    v = 0,
    atTill = false,
    lastMouse = null,
    drag = false,
    attempt = 0,
    target = "Sourdough",
    answerTimer;
  let dialogYes,
    dialogNo,
    footfall = 0;
  const pos = new T.Vector3(),
    forward = new T.Vector3(),
    right = new T.Vector3();
  const market = __MARKET__
    ? errand({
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
        fx: () => fx,
        format,
        showScore() {
          mode = "end";
          ui.finish.hidden = false;
        },
        finishRun() {
          mode = "unpacking";
          release();
          fx?.inside(false);
          ui.dialog.hidden = ui.hud.hidden = true;
          ui.finish.hidden = true;
          return (performance.now() - start) / 1000;
        },
      })
    : null;
  let aerial;
  if (__AUDIT__ && market) {
    const probe = camera.clone();
    window.inspectMarket = {
      drone(x,y,z,u,h,v,fov=48){
        aerial??=new T.PerspectiveCamera(48,1,.04,90);
        aerial.fov=fov;
        aerial.aspect=camera.aspect;
        aerial.position.set(x,y,z);
        aerial.up.set(0,1,0);
        if(x===u&&z===v)aerial.up.set(0,0,-1);
        aerial.lookAt(u,h,v);
        aerial.updateProjectionMatrix();
        ui.hud.hidden=true;
        renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),3.17)];
      },
      get restocker() { return displays.shoppers.worker.status; },
      get bonuses() { return displays.bonuses.locations; },
      get wet() {
        return { station: displays.wet.station?.id, center: displays.wet.center, crossings: market.wetCrossings };
      },
      get openLane() { return displays.staff.openLane; },
      get shoppers() {
        return displays.shoppers.people.map((p) => ({
          xyz: p.person.position.toArray(),
          route: p.route,
          line: p.line,
          name: p.person.name,
        }));
      },
      ray(id, x, y, z, offset) {
        const u = displays.units[id];
        probe.position.set(x, y, z);
        probe.lookAt(u.home.x, u.home.y + offset, u.home.z);
        if (
          !market.free(x, z) ||
          probe.rotation.x < -0.68 ||
          probe.rotation.x > 1.14
        )
          return false;
        probe.updateMatrixWorld();
        return displays.hit(probe) === u;
      },
      at(x, z, rot, tilt) {
        if (!market.free(x, z)) throw Error("blocked");
        pos.set(x, 1.602, z);
        yaw = rot;
        pitch = tilt;
      },
      get state() {
        return {
          x: pos.x,
          z: pos.z,
          yaw,
          pitch,
          mode,
          down,
          focus: market.focus?.id,
          highlighted: displays.selected(),
          away: displays.units.filter((p) => p.away).map((p) => p.id),
        };
      },
      get stock() {
        return displays.units.map((u) => ({
          id: u.id,
          name: u.name,
          xyz: u.home.toArray(),
          station: u.station,
          side: u.side,
        }));
      },
    };
  }
  const hint = () =>
    target === "Sourdough"
      ? "The tangy one for toast."
      : "The long one for garlic bread.";
  function setGoal() {
    if (market) return;
    ui.clue.textContent = hint();
    const carrying = Boolean(stored || inHand);
    ui.item.textContent = carrying ? "✓ Bread" : "1 × Bread";
    ui.points.textContent = carrying ? "+" + itemPoints + " pts" : "";
    ui.list.classList.toggle("checked", carrying);
    if (carrying) ui.clue.textContent = stored ? "In basket" : "In hand";
    if (asked)
      ui.clue.textContent =
        target + (carrying ? (stored ? " · In basket" : " · In hand") : "");
    ui.best.textContent = best() ? "Best time  ·  " + format(best()) : "";
  }
  function stage() {
    const wide = innerWidth > 850;
    camera.position.set(wide ? 0.48 : 0, 1.658, wide ? 1.54 : 2.33);
    camera.rotation.set(-0.178, wide ? 0.49 : 0, 0, "YXZ");
    draw();
    opening.mount();
    opening.animate(performance.now());
  }
  function draw() {
    renderer.clear();
    const view = market
      ? displays.staff.frame(camera, mode, performance.now())
      : camera;
    if (__AUDIT__ && aerial){displays.prepareView(aerial);renderer.render(world,aerial);return;}
    if (market) displays.prepareView(view);
    renderer.render(world, view);
    if(market) displays.shoppers.captions?.frame(view,mode,performance.now(),down);
    if (mode !== "lobby" && mode !== "end" && view === camera) {
      renderer.clearDepth();
      renderer.render(overlay, hands);
    }
  }
  function reset(m) {
    world.add(m);
    m.position.copy(m.userData.original);
    m.quaternion.copy(m.userData.spin);
    m.scale.setScalar(1);
  }
  async function begin() {
    if(mode!=="lobby" || ui.start.disabled)return;
    if(!ui.incoming.hidden)return play();
    enableAudio();
    ui.start.disabled=true;
    if(market){
      ui.difficulty.disabled=ui.nickname.disabled=ui.shuffle.disabled=true;
      ui.start.querySelector("span").textContent="Getting list…";
      try{await market.prepare()}catch(error){
        ui.nameError.textContent=error.message;
        ui.nameError.hidden=false;
        ui.difficulty.disabled=ui.nickname.disabled=ui.shuffle.disabled=ui.start.disabled=false;
        ui.start.querySelector("span").textContent="Play";
        ui.nickname.focus();ui.nickname.select();
        return;
      }
      ui.profile.hidden=true;
      ui.nickname.blur();
    }
    fx?.ping();
    opening.receive(market?.request.pose);
    ui.course.hidden=true;
    ui.incoming.hidden=false;
    ui.start.querySelector("span").textContent="Start run";
    if(market){
      const {voice,text}=market.request;
      setTimeout(()=>fx?.speak(voice,text,1),340);
    }
    setTimeout(()=>ui.start.disabled=false,660);
  }
  // One capture for the entire shopping session. The basket and dialogs
  // consume the same relative motion as the camera, without unlocking.
  const captured = () => document.pointerLockElement === canvas;
  const choosing = () => mode === "phone" || mode === "meat" || mode === "pay";
  let requesting = false;
  function capture() {
    if (document.pointerLockElement || requesting || mode !== "play") return;
    requesting = true;
    try {
      canvas.requestPointerLock()?.catch(() => { requesting = false; });
    } catch {
      requesting = false;
    }
  }
  function release() {
    menu.reset();
    drag = false;
    if (captured()) document.exitPointerLock();
  }
  function play() {
    enableAudio();
    if (mode === "end" || mode === "lobby" || mode === "retry") {
      fx?.inside(true);
      footfall = 0;
      motion.reset(!market && attempt === 0);
      for (const m of loaves) {
        reset(m);
        m.material.emissive.set(0);
      }
      renderer.shadowMap.needsUpdate = true;
      inHand = stored = focus = null;
      asked = down = false;
      air = v = 0;
      yaw = 0;
      pitch = -0.13;
      pos.set(0, 1.604, 2.38);
      if (market) {
        market.reset(mode === "retry");
        // Frame the first turn above the basket handle and the prompt.
        pitch = -0.18;
        yaw = 0.32;
      }
      target = attempt++ % 2 ? "Italian" : "Sourdough";
      ui.message.hidden = true;
      clearTimeout(answerTimer);
      start = performance.now();
      setGoal();
    }
    menu.reset();
    drag = false;
    keys.clear();
    mode = "play";
    ui.backdrop.hidden = true;
    ui.hud.hidden = false;
    ui.finish.hidden = ui.dialog.hidden = ui.lobby.hidden = true;
    last = performance.now();
    capture();
  }
  function dialog(type, tag, title, desc, yes, no, fn, cancel = play) {
    mode = type;
    menu.reset();
    drag = false;
    delete ui.dialog.dataset.contact;
    market?.hideCues();
    ui.dialog.dataset.screen = type;
    ui.dialog.classList.toggle(
      "conversation",
      !!market && (type === "pay" || type === "meat"),
    );
    keys.clear();
    ui.hud.hidden = true;
    ui.dialog.hidden = false;
    ui.context.dataset.tag = tag;
    ui.context.textContent = tag;
    ui.heading.textContent = title;
    ui.desc.textContent = desc;
    ui.dialog.classList.toggle("payment", type === "pay");
    ui.yes.textContent = yes;
    ui.no.hidden = false;
    ui.no.textContent = no;
    numberChoice(ui.yes, market && type === "phone" ? 0 : 1);
    numberChoice(ui.no, 2);
    dialogYes = fn;
    dialogNo = cancel;
    if (type === "pause") release();
  }
  function phone() {
    if (market) return market.phone();
    dialog(
      "phone",
      "Phone   /   Wife",
      asked ? target : "Which bread?",
      asked
        ? "“I said " + target.toLowerCase() + ", babe.”"
        : "Send a text for the exact variety. It costs " + breadText + " points. The clock keeps running.",
      asked ? "Back to shopping" : "Send text   −" + breadText + " pts",
      asked ? "Close" : "Keep guessing",
      () => {
        asked = true;
        setGoal();
        fx?.ping();
        ui.messageText.textContent =
          target === "Italian"
            ? "Italian, babe. The long one."
            : "Sourdough, babe. The round one.";
        ui.message.hidden = false;
        clearTimeout(answerTimer);
        answerTimer = setTimeout(() => (ui.message.hidden = true), 3200);
        play();
      },
    );
  }
  function pause() {
    if (mode === "play") leaveBasket();
    if (mode === "play")
      dialog(
        "pause",
        "Quick break",
        "You paused. Her hunger didn’t.",
        "The clock’s still running.",
        "Resume",
        "Restart run",
        play,
      );
    if (mode === "pause")
      dialogNo = () => {
        attempt--;
        fx?.inside(false);
        mode = "retry";
        play();
      };
  }
  function finish(bag) {
    let elapsed = (performance.now() - start) / 1000;
    const win = stored.name === target,
      penalty = (asked ? breadText : 0) + (bag ? 0 : 1);
    const score = Math.max(
      0,
      itemPoints +
        Math.round(1125 / Math.pow(Math.max(1, elapsed / 10), 0.87)) -
        penalty,
    );
    const time = elapsed,
      prev = best();
    if (win) best(time);
    mode = "end";
    release();
    fx?.inside(false);
    ui.dialog.hidden = ui.hud.hidden = true;
    ui.finish.hidden = false;
    ui.picture.classList.toggle("wrong", !win);
    ui.picture.classList.toggle("closeup", target === "Italian");
    ui.outcome.textContent = win
      ? prev && time >= prev
        ? "Groceries approved"
        : "Personal best  /  Bakery"
      : "Wrong loaf  /  Unranked";
    ui.verdict.textContent = win ? score + " points" : "Game over";
    ui.quote.textContent = win
      ? "“You remembered the " + target.toLowerCase() + "!”"
      : "“You bought " +
        stored.name.toLowerCase() +
        ". I asked for " +
        target.toLowerCase() +
        ".”";
    ui.receipt.innerHTML =
      "<div><strong>" +
      format(elapsed) +
      "</strong><br>" +
      (win ? "Bread +" + itemPoints + " · " : "") +
      (penalty
        ? [asked ? "Text −" + breadText : "", !bag ? "Bag −1" : ""]
            .filter(Boolean)
            .join(" · ")
        : "No penalties") +
      '</div><div style="text-align:right">' +
      (best() ? "Best time<br><b>" + format(best()) + "</b>" : "Try again") +
      "</div>";
    fx?.tone(win ? 352 : 285, win ? 704 : 92, 0.38);
  }
  function checkout() {
    if (!stored) return;
    fx?.tone(1320, 1320, 0.21);
    dialog(
      "pay",
      "Lane 03  /  $" + (stored.name === "Italian" ? "4.49" : "6.99"),
      "Need a bag?",
      "“Hey honey, your wife must be hungry, huh?”",
      "I brought one  ·  Pay",
      "I need a bag   −1 pt",
      () => finish(true),
    );
    dialogNo = () => finish(false);
  }
  function carry(m) {
    inHand = m;
    const spin =
      m.name === "Italian"
        ? new T.Euler(1.01, 0.36, -0.35)
        : new T.Euler(0.61, 0, 0);
    motion.transfer(
      m,
      held,
      new T.Vector3(),
      new T.Quaternion().setFromEuler(spin),
      "pick",
    );
    fx?.touch();
    if (!stored) {
      setGoal();
      fx?.tone(698, 698, 0.2, 0.031, 0.067);
      fx?.tone(1046, 1046, 0.24, 0.026, 0.13);
    }
    renderer.shadowMap.needsUpdate = true;
  }
  function stow() {
    if (inHand) {
      stored = inHand;
      inHand = null;
      const spin = new T.Euler(
        0.16,
        stored.name === "Italian" ? 1.26 : 0,
        stored.name === "Italian" ? -0.19 : 0,
      );
      motion.transfer(
        stored,
        basket,
        new T.Vector3(0, 0.122, 0),
        new T.Quaternion().setFromEuler(spin),
        "drop",
      );
      fx?.drop(0.18);
    } else if (stored) {
      carry(stored);
      stored = null;
    }
    setGoal();
  }
  function action() {
    if (market) return market.control();
    if (inHand) {
      if (down) {
        stow();
        return;
      }
      if (pos.z < 1.91 && Math.abs(pos.x) < 1.48 && Math.cos(yaw) > 0.45) {
        motion.transfer(
          inHand,
          world,
          inHand.userData.original,
          inHand.userData.spin,
          "return",
        );
        inHand = null;
        fx?.touch();
        setGoal();
        renderer.shadowMap.needsUpdate = true;
      }
      return;
    }
    if (stored) {
      if (down) stow();
      else if (atTill) checkout();
      return;
    }
    if (focus) carry(focus);
  }
  function leaveBasket() {
    if (!market?.down) return;
    market.leaveBasket();
    pitch = -0.24;
    motion.leaveBasket(pitch);
    down = drag = false;
  }
  function aim(dx, dy) {
    if (market?.down) {
      if (!market.aim(dx, dy)) leaveBasket();
      return;
    }
    yaw -= dx * 0.0023;
    pitch = clamp(pitch - dy * (market && held.children.length && dy > 0 ? 0.0045 : 0.0023), -1.47, 1.15);
  }
  function tick(dt, now) {
    const has = (code) => (keys.has(code) ? 1 : 0);
    const f = has("KeyW") - has("KeyS"),
      s = has("KeyD") - has("KeyA");
    const crouch = has("KeyC") || has("ControlLeft");
    yaw += (has("ArrowLeft") - has("ArrowRight")) * dt * 1.86;
    pitch = clamp(
      pitch + (has("ArrowUp") - has("ArrowDown")) * dt * (market && !down && held.children.length ? 1.85 : 1.2),
      -1.47,
      1.15,
    );
    const sprint = has("ShiftLeft") || has("ShiftRight");
    const speed =
      (dt * motion.speed(dt, s || f, sprint, crouch)) /
      Math.max(1, Math.hypot(s, f));
    const px = pos.x,
      pz = pos.z;
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const dx = (f * forward.x + s * right.x) * speed,
      dz = (f * forward.z + s * right.z) * speed;
    // Counter, shelving, checkout and window clearance.
    const free = (x, z) => x < 3.033 || z < 1.93 || z > 5.09;
    if (market) {
      displays.shoppers.move(pos,dx,dz,market.free,displays.staff.positions);
      if(displays.bonuses.update(dt,px,pz,pos.x,pos.z)) market.collectMinute();
      if(displays.wet.step(px,pz,pos.x,pos.z,sprint && !crouch && (s!==0 || f!==0))) market.wetWarning();
    } else {
      if (free(pos.x + dx, pos.z)) pos.x = clamp(pos.x + dx, -3.56, 3.54);
      if (free(pos.x, pos.z + dz)) pos.z = clamp(pos.z + dz, 0.837, 5.067);
    }
    const airborne = air > 0;
    v -= dt * 9.81;
    air += v * dt;
    if (air <= 0) {
      v = 0;
      air = 0;
    }
    pos.y = T.MathUtils.damp(pos.y, crouch ? 1.21 : 1.602, 12, dt);
    const state = motion.update(
      dt,
      now,
      pos,
      pitch,
      yaw,
      air,
      Math.hypot(pos.x - px, pos.z - pz),
      s,
    );
    if (air === 0) {
      footfall += Math.hypot(pos.x - px, pos.z - pz);
      if (airborne || footfall > 0.65 + state.rush * 0.33) {
        fx?.step(state.rush);
        footfall = 0;
        if (airborne && (stored || market?.hasItems)) fx?.drop(0.03);
      }
    }
    down = state.down;
    ui.clock.style.setProperty("--rush", state.rush.toFixed(2));
    let prompt;
    if (market) {
      prompt = market.update(dt, now, yaw, pitch, down, (now - start) / 1000);
    } else {
      const close = pos.z < 1.91 && Math.abs(pos.x) < 1.48;
      atTill =
        pos.x > 1.91 && Math.abs(pos.z - 3.51) < 1.55 && forward.x > 0.22;
      const dir = Math.atan2(3.55 - pos.x, pos.z - 3.51) + yaw;
      ui.guide.hidden = !stored || down || atTill;
      ui.guide.style.setProperty("--angle", dir + "rad");
      ray.setFromCamera({ x: 0, y: 0 }, camera);
      const hit = ray.intersectObjects(loaves, false)[0];
      const point = ray.ray.at(
        Math.max(0, (pos.z - 0.04) / Math.max(0.01, -ray.ray.direction.z)),
        new T.Vector3(),
      );
      let chosen = hit?.object;
      if (
        !chosen &&
        Math.abs(point.x) < 0.8 &&
        point.y >= 0.88 &&
        point.y < 1.54 &&
        forward.z < 0
      )
        chosen = loaves
          .filter((m) => Math.sign(m.position.x) === Math.sign(point.x))
          .sort(
            (a, b) =>
              a.position.distanceToSquared(point) -
              b.position.distanceToSquared(point),
          )[0];
      if (
        !close ||
        down ||
        stored ||
        inHand ||
        Math.abs(pos.x - (chosen?.position.x || 0)) > 1.13
      )
        chosen = null;
      if ((focus || null) !== chosen) {
        if (focus) {
          focus.material.emissive.set(0);
        }
        if (chosen) {
          chosen.material.emissive.set(0x563000);
        }
        focus = chosen;
      }
      const canReturn = close && Math.cos(yaw) > 0.45;
      ui.cross.classList.toggle(
        "target",
        !!(
          focus ||
          (stored && (atTill || down)) ||
          (inHand && (down || canReturn))
        ),
      );
      prompt = inHand
        ? down
          ? "<kbd>E</kbd> Put " + inHand.name + " in basket"
          : '<span class="drop">↓</span> Look down to put it away' +
            (canReturn
              ? '<span class="secondary"><kbd>E</kbd>Return</span>'
              : "")
        : stored
          ? down
            ? "<kbd>E</kbd> Take " + stored.name + " out"
            : atTill
              ? "<kbd>E</kbd> Check out"
              : ""
          : focus
            ? "<kbd>E</kbd> Pick up " + focus.name
            : close
              ? "Aim at a loaf"
              : "Walk up to the bread";
    }
    if (ui.prompt.innerHTML !== prompt) {
      ui.prompt.innerHTML = prompt;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        ui.prompt.animate(
          [
            { opacity: 0.4, transform: "translateY(5px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 125, easing: "ease-out" },
        );
    }
    const real = Math.max(0,(now-start)/1000);
    const time = market ? timeLabel(market.timeLeft(real)) : format(real);
    if (clock.textContent !== time) clock.textContent = time;
  }
  function frame(now) {
    if (mode === "lobby") opening.animate(now);
    if (mode === "unpacking") displays.kitchen.frame(now);
    if (market && ["play","meat","phone","pay","pause"].includes(mode)) {
      const remaining = market.timeLeft((now-start)/1000);
      if(remaining) market.pressureTick((now-start)/1000,mode==="play");
      if (!remaining) market.expire();
      else if (mode !== "play") {
        const tag = mode === "phone" ? "" : ui.context.dataset.tag + " · ";
        const time = tag + timeLabel(remaining) + " left";
        if (ui.context.textContent !== time) ui.context.textContent = time;
      }
    }
    if (choosing()) menu.frame();
    if (market && (mode === "meat" || mode === "pay")) draw();
    if (mode === "play") {
      tick(Math.max(0, Math.min(0.06, (now - last) / 1000)), now);
      draw();
    }
    last = now;
    requestAnimationFrame(frame);
  }
  ui.start.onclick = begin;
  ui.again.onclick = () => {
    if (!market) return play();
    market.next();
    mode="lobby";
    ui.lobby.hidden=ui.backdrop.hidden=false;
    ui.incoming.hidden=ui.finish.hidden=true;
    ui.difficulty.disabled=ui.nickname.disabled=ui.shuffle.disabled=ui.start.disabled=false;
    market.hideCues();
    ui.profile.hidden=false;
    ui.start.querySelector("span").textContent="Play";
    stage();
  };
  ui.yes.onclick = () => dialogYes();
  ui.no.onclick = () => dialogNo();
  addEventListener("keydown", (e) => {
    if(document.querySelector("#rankings[open]"))return;
    if(e.target.matches?.("input")){
      if(e.target===ui.nickname&&e.key==="Enter"&&!e.repeat){e.preventDefault();begin()}
      return;
    }
    if((mode==="lobby" || mode==="end") && e.target.matches?.("button,a") && ["Enter","Space"].includes(e.code))return;
    if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== "ControlLeft"))
      return;
    if (e.repeat) return;
    if (e.code === "KeyM") {
      enableAudio();
      ui.muted.hidden = !fx?.toggle();
      return;
    }
    if (mode === "lobby" || mode === "end") {
      if (e.code === "Enter") {
        e.preventDefault();
        mode === "lobby" ? begin() : ui.again.onclick();
      }
      return;
    }
    if (mode === "unpacking") {
      if (choiceKey(e) === "1" || ["Enter","KeyE","Escape","Space"].includes(e.code)) {
        e.preventDefault();
        displays.kitchen.skip();
      }
      return;
    }
    if (mode !== "play") {
      const shortcut = choiceKey(e);
      if (!ui.dialog.hidden && shortcut) {
        e.preventDefault();
        ui.dialog.querySelector(`button[data-shortcut="${shortcut}"]:not([hidden]):not(:disabled)`)?.click();
        return;
      }
      if (e.code === "Enter" && e.target.matches?.("button")) return;
      if (e.code === "Escape") {
        play();
      } else if (
        e.code === "Enter" ||
        e.code === "KeyE" ||
        (mode === "phone" && e.code === (ui.dialog.dataset.contact === "clerk" ? "KeyT" : "KeyF"))
      )
        { e.preventDefault(); dialogYes(); }
      return;
    }
    e.preventDefault();
    if (e.code === "ArrowUp" && market?.down) {
      leaveBasket();
      return;
    }
    keys.add(e.code);
    if (e.code === "KeyE") action();
    if (e.code === "KeyR") market?.freezer();

    if (market && e.code === "KeyT") {
      market.tips();
    }
    if (e.code === "KeyF") {
      fx?.tone(444, 636);
      phone();
    }
    if (e.code === "Escape") pause();
    if (e.code === "Space" && air === 0) {
      v = 2.1;
      fx?.tone(111, 55);
    }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => {
    keys.clear();
    if (mode === "play") pause();
    else release();
  });
  document.addEventListener("pointerlockerror", () => { requesting = false; });
  document.addEventListener("pointerlockchange", () => {
    requesting = false;
    if (captured()) {
      if (mode !== "play" && !choosing()) release();
    } else {
      menu.reset();
      if (mode === "play") pause();
    }
  });
  // When capture is unavailable, keep native menu buttons and drag to
  // look. Retry only on an explicit canvas click, never on a mouse move.
  document.addEventListener("mouseleave", () => {
    if (mode === "play" && !captured()) leaveBasket();
  });
  addEventListener("mousemove", (e) => {
    if (mode === "play" && (captured() || drag || market?.down))
      aim(e.movementX, e.movementY);
    else if (choosing() && captured()) menu.move(e.movementX, e.movementY);
  });
  canvas.addEventListener("wheel", e => {
    if (choosing() && captured()) {
      e.preventDefault();
      menu.scroll(e);
    }
  }, { passive: false });
  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    if (choosing() && captured()) return menu.press();
    if (mode === "play") {
      if (!captured()) capture();
      drag = true;
      lastMouse = [e.clientX, e.clientY];
    }
  });
  addEventListener("mouseup", (e) => {
    if (e.button !== 0) return;
    if (choosing() && captured()) return menu.release();
    if (mode === "play" && drag &&
        (captured() || Math.hypot(e.clientX - lastMouse[0], e.clientY - lastMouse[1]) < 4))
      action();
    drag = false;
  });
  addEventListener("resize", () => {
    if (mode === "lobby") stage();
    else if (mode !== "unpacking") draw();
  });
  setGoal();
  window.loadShop?.(96,"Lighting the aisles");
  await new Promise(requestAnimationFrame);
  stage();
  window.loadShop?.(100,"Ready");
  if(market){
    await new Promise(requestAnimationFrame);
    ui.loading.hidden=true;
    ui.profile.hidden=false;
  }
  ui.start.disabled = false;
  ui.start.querySelector("span").textContent = "Play";
  requestAnimationFrame(frame);
}
run().catch((e) => {
  console.error(e);
  if($("#loading"))$("#loading").hidden=true;
  $("#failed").hidden = false;
  $("#failed").textContent =
    "Grocery Runner needs WebGL 2. Open this file in Chrome or Safari with hardware acceleration enabled. " +
    e.message;
});
