import { makeAudio } from "./audio.js";
import * as T from "three";
import { makeOpening } from "./opening.js";
import { makeMotion } from "./motion.js";
import { makeShop } from "./scene.js";
const $ = (q) => document.querySelector(q);
const clamp = T.MathUtils.clamp;
const itemPoints = 25;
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
  await Promise.all([
    document.fonts.load("800 16px DM"),
    document.fonts.load("italic 800 24px Race"),
  ]);
  const canvas = $("#shop");
  const { renderer, world, overlay, camera, hands, loaves, basket, held, ray } =
    await makeShop(canvas);
  const motion = makeMotion({ camera, hands, basket, world, held, renderer });
  const ui = {};
  for (const el of document.querySelectorAll("[id]")) ui[el.id] = el;
  for (const el of document.querySelectorAll("i, #picture, #cashier")) {
    const img = new Image();
    img.src = ui.art.src;
    img.alt = "";
    el.appendChild(img);
  }
  const opening = await makeOpening(renderer, ui);
  const clock = $("#clock span");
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
  const hint = () =>
    target === "Sourdough"
      ? "The tangy one for toast."
      : "The long one for garlic bread.";
  function setGoal() {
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
    renderer.render(world, camera);
    if (mode !== "lobby" && mode !== "end") {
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
  function begin() {
    if (mode !== "lobby" || ui.start.disabled) return;
    if (ui.incoming.hidden) {
      enableAudio();
      fx?.ping();
      opening.receive();
      ui.start.disabled = true;
      ui.course.hidden = true;
      ui.incoming.hidden = false;
      ui.start.querySelector("span").textContent = "Start run";
      setTimeout(() => (ui.start.disabled = false), 660);
    } else play();
  }
  function play() {
    enableAudio();
    if (mode === "end" || mode === "lobby") {
      fx?.inside(true);
      footfall = 0;
      motion.reset(attempt === 0);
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
      target = attempt++ % 2 ? "Italian" : "Sourdough";
      ui.message.hidden = true;
      clearTimeout(answerTimer);
      start = performance.now();
      setGoal();
    }
    drag = false;
    keys.clear();
    mode = "play";
    ui.backdrop.hidden = true;
    ui.hud.hidden = false;
    ui.finish.hidden = ui.dialog.hidden = ui.lobby.hidden = true;
    last = performance.now();
    if (!document.pointerLockElement)
      try {
        canvas.requestPointerLock()?.catch(() => {});
      } catch {}
  }
  function dialog(type, tag, title, desc, yes, no, fn) {
    mode = type;
    keys.clear();
    ui.hud.hidden = true;
    ui.dialog.hidden = false;
    ui.context.textContent = tag;
    ui.heading.textContent = title;
    ui.desc.textContent = desc;
    ui.dialog.classList.toggle("payment", type === "pay");
    ui.yes.textContent = yes;
    ui.no.textContent = no;
    dialogYes = fn;
    dialogNo = play;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function phone() {
    dialog(
      "phone",
      "Phone   /   Wife",
      asked ? target : "Which bread?",
      asked
        ? "“I said " + target.toLowerCase() + ", babe.”"
        : "Send a text for the exact variety. It costs 10 points. The clock keeps running.",
      asked ? "Back to shopping" : "Send text   −10 pts",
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
    if (mode === "play")
      dialog(
        "pause",
        "Controls",
        "Take a breath",
        "The clock keeps running. Move with WASD and aim with the mouse or arrow keys. Press E at the shelf or look down and press E at the basket. Pay at lane 3 on your right. Press M to toggle sound.",
        "Resume",
        "Restart run",
        play,
      );
    if (mode === "pause")
      dialogNo = () => {
        attempt--;
        mode = "lobby";
        play();
      };
  }
  function finish(bag) {
    let elapsed = (performance.now() - start) / 1000;
    const win = stored.name === target,
      penalty = (asked ? 10 : 0) + (bag ? 0 : 1);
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
        ? [asked ? "Text −10" : "", !bag ? "Bag −1" : ""]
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
  function aim(dx, dy) {
    yaw -= dx * 0.0023;
    pitch = clamp(pitch - dy * 0.0023, -1.47, 1.15);
  }
  function tick(dt, now) {
    const has = (code) => (keys.has(code) ? 1 : 0);
    const f = has("KeyW") - has("KeyS"),
      s = has("KeyD") - has("KeyA");
    const crouch = has("KeyC") || has("ControlLeft");
    yaw += (has("ArrowLeft") - has("ArrowRight")) * dt * 1.86;
    pitch = clamp(
      pitch + (has("ArrowUp") - has("ArrowDown")) * dt * 1.2,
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
    if (free(pos.x + dx, pos.z)) pos.x = clamp(pos.x + dx, -3.56, 3.54);
    if (free(pos.x, pos.z + dz)) pos.z = clamp(pos.z + dz, 0.837, 5.067);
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
        if (airborne && stored) fx?.drop(0.03);
      }
    }
    down = state.down;
    ui.clock.style.setProperty("--rush", state.rush.toFixed(2));
    const close = pos.z < 1.91 && Math.abs(pos.x) < 1.48;
    atTill = pos.x > 1.91 && Math.abs(pos.z - 3.51) < 1.55 && forward.x > 0.22;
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
    const prompt = inHand
      ? down
        ? "<kbd>E</kbd> Put " + inHand.name + " in basket"
        : '<span class="drop">↓</span> Look down to put it away' +
          (canReturn ? '<span class="secondary"><kbd>E</kbd>Return</span>' : "")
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
    clock.textContent = format((now - start) / 1000);
  }
  function frame(now) {
    if (mode === "lobby") opening.animate(now);
    if (mode === "play") {
      tick(Math.max(0, Math.min(0.06, (now - last) / 1000)), now);
      draw();
    }
    last = now;
    requestAnimationFrame(frame);
  }
  ui.start.onclick = begin;
  ui.again.onclick = play;
  ui.yes.onclick = () => dialogYes();
  ui.no.onclick = () => dialogNo();
  addEventListener("keydown", (e) => {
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
        mode === "lobby" ? begin() : play();
      }
      return;
    }
    if (mode !== "play") {
      if (e.code === "Escape") {
        play();
      } else if (
        e.code === "Enter" ||
        e.code === "KeyE" ||
        (mode === "phone" && e.code === "KeyF")
      )
        dialogYes();
      return;
    }
    e.preventDefault();
    keys.add(e.code);
    if (e.code === "KeyE") action();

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
    pause();
  });
  addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement) pause();
  });
  addEventListener("mousemove", (e) => {
    if (mode === "play" && (document.pointerLockElement === canvas || drag))
      aim(e.movementX, e.movementY);
  });
  canvas.addEventListener("mousedown", (e) => {
    if (mode === "play") {
      drag = true;
      lastMouse = [e.clientX, e.clientY];
    }
  });
  addEventListener("mouseup", (e) => {
    if (
      mode === "play" &&
      drag &&
      (document.pointerLockElement ||
        Math.hypot(e.clientX - lastMouse[0], e.clientY - lastMouse[1]) < 4)
    )
      action();
    drag = false;
  });
  addEventListener("resize", () => {
    if (mode === "lobby") stage();
    else draw();
  });
  setGoal();
  stage();
  ui.start.disabled = false;
  ui.start.querySelector("span").textContent = "Play";
  requestAnimationFrame(frame);
}
run().catch((e) => {
  console.error(e);
  $("#failed").hidden = false;
  $("#failed").textContent =
    "The bakery needs WebGL 2. Open this file in Chrome or Safari with hardware acceleration enabled. " +
    e.message;
});
