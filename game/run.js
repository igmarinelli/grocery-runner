import * as T from "three";
import { makeShop } from "./scene.js";
const $ = (q) => document.querySelector(q);
const clamp = T.MathUtils.clamp;
let audio;
function sound(from, to, length = 0.12, vol = 0.045) {
  if (!audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.start();
  osc.stop(t + length + 0.02);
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
  await document.fonts.load("800 16px DM");
  const canvas = $("#shop");
  const { renderer, world, overlay, camera, hands, loaves, basket, held, ray } =
    await makeShop(canvas);
  const ui = {};
  for (const el of document.querySelectorAll("[id]")) ui[el.id] = el;
  for (const el of document.querySelectorAll("i, #picture, #cashier")) {
    const img = new Image();
    img.src = ui.art.src;
    img.alt = "";
    el.appendChild(img);
  }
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
    step = 0,
    air = 0,
    v = 0,
    atTill = false,
    lastMouse = null,
    drag = false,
    move = 0,
    attempt = 0,
    target = "Sourdough",
    answerTimer;
  let dialogYes, dialogNo;
  const pos = new T.Vector3(),
    forward = new T.Vector3(),
    right = new T.Vector3();
  const hint = () =>
    target === "Sourdough"
      ? "The tangy one for toast."
      : "The long one for garlic bread.";
  function setGoal() {
    ui.clue.textContent = asked ? target : hint();
    ui.item.textContent = stored ? "✓ Bread in basket" : "1 × Bread";
    ui.best.textContent = best() ? "Best time  ·  " + format(best()) : "";
  }
  function stage() {
    const wide = innerWidth > 850;
    camera.position.set(wide ? 0.483 : 0, 1.658, wide ? 1.57 : 2.33);
    camera.rotation.set(-0.178, wide ? 0.49 : 0, 0, "YXZ");
    draw();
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
  function play() {
    audio ??= window.AudioContext ? new AudioContext() : null;
    audio?.resume().catch(() => {});
    if (mode === "end" || mode === "lobby") {
      for (const m of loaves) reset(m);
      inHand = stored = focus = null;
      asked = down = false;
      air = v = move = step = 0;
      yaw = 0;
      pitch = -0.13;
      pos.set(0, 1.604, 2.38);
      target = attempt++ % 2 ? "Italian" : "Sourdough";
      ui.message.hidden = true;
      clearTimeout(answerTimer);
      start = performance.now();
      setGoal();
    }
    keys.clear();
    mode = "play";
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
        sound(540, 950);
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
        "Your time keeps running. Use WASD to walk. Move the mouse or use the arrow keys to aim. E picks up or returns bread. B moves it into or out of the basket. Look right for lane 3.",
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
      Math.round(1150 / Math.pow(Math.max(1, elapsed / 10), 0.87)) - penalty,
    );
    const time = elapsed,
      prev = best();
    if (win) best(time);
    mode = "end";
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
      (penalty
        ? [asked ? "Text −10" : "", !bag ? "Bag −1" : ""]
            .filter(Boolean)
            .join(" · ")
        : "No penalties") +
      '</div><div style="text-align:right">' +
      (best() ? "Best time<br><b>" + format(best()) + "</b>" : "Try again") +
      "</div>";
    sound(win ? 352 : 285, win ? 704 : 92, 0.38);
  }
  function checkout() {
    if (!stored) return;
    sound(860, 860);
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
    held.add(m);
    m.position.set(0, 0, 0);
    m.rotation.set(0.61, 0, m.name === "Italian" ? 0.13 : 0);
    if (m.name === "Italian") m.rotation.set(1.01, 0.36, -0.35);
    sound(170, 245);
    renderer.shadowMap.needsUpdate = true;
  }
  function stow() {
    if (inHand) {
      stored = inHand;
      inHand = null;
      basket.add(stored);
      stored.position.set(0, 0.122, 0);
      stored.rotation.set(
        0.16,
        stored.name === "Italian" ? 1.26 : 0,
        stored.name === "Italian" ? -0.19 : 0,
      );
      sound(128, 49, 0.16);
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
        reset(inHand);
        inHand = null;
        sound(115, 62);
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
    const speed =
      (dt * (crouch ? 1 : has("ShiftLeft") || has("ShiftRight") ? 4.6 : 2.24)) /
      Math.max(1, Math.hypot(s, f));
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const dx = (f * forward.x + s * right.x) * speed,
      dz = (f * forward.z + s * right.z) * speed;
    // Counter, shelving, checkout and window clearance.
    const free = (x, z) => x < 3.033 || z < 1.93 || z > 5.09;
    if (free(pos.x + dx, pos.z)) pos.x = clamp(pos.x + dx, -3.56, 3.54);
    if (free(pos.x, pos.z + dz)) pos.z = clamp(pos.z + dz, 0.837, 5.067);
    v -= dt * 9.81;
    air += v * dt;
    if (air <= 0) {
      v = 0;
      air = 0;
    }
    pos.y = T.MathUtils.damp(pos.y, crouch ? 1.21 : 1.602, 12, dt);
    step += Math.hypot(dx, dz) * 5.8;
    move = T.MathUtils.damp(move, f || s ? 1 : 0, 9, dt);
    camera.position.copy(pos);
    camera.position.y += air + 0.014 * Math.sin(step) * move;
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    down = pitch < -0.79;
    const look = T.MathUtils.smoothstep(-pitch, 0.52, 1.01);
    basket.position.set(
      -0.29 * (1 - look),
      -0.425 + 0.289 * look + move * 0.007 * Math.sin(step),
      -0.504 - 0.09 * look,
    );
    basket.rotation.set(
      0.18 + look * 0.616,
      0.22 * (1 - look),
      0.02 * Math.sin(step) * move,
    );
    held.position.set(
      Math.min(0.27, 0.19 * hands.aspect),
      -0.136 + 0.014 * move * Math.sin(step),
      -0.558,
    );
    held.rotation.y = 0.27 + Math.sin(now * 0.0018) * 0.04;
    const close = pos.z < 1.91 && Math.abs(pos.x) < 1.48;
    atTill = pos.x > 1.91 && Math.abs(pos.z - 3.51) < 1.55 && forward.x > 0.22;
    const dir = Math.atan2(3.55 - pos.x, pos.z - 3.51) + yaw;
    ui.guide.hidden = !stored || down || atTill;
    ui.guide.textContent =
      Math.cos(dir) > 0.88
        ? "Lane 3   ↑"
        : Math.sin(dir) > 0
          ? "Lane 3   →"
          : "←   Lane 3";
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
        ? "E  ·  Stow " + inHand.name
        : canReturn
          ? "E  ·  Return loaf    /    B  ·  Stow in basket"
          : "Look down and press E to stow  ·  or B"
      : stored
        ? down
          ? "E  ·  Take " + stored.name + " out"
          : atTill
            ? "E  ·  Check out at lane 3"
            : "Follow lane 3  ·  B to retrieve bread"
        : focus
          ? "E  ·  Pick up " + focus.name
          : close
            ? "Aim at a loaf  ·  Mouse or arrow keys"
            : "Walk up to the bread  ·  W A S D";
    if (ui.prompt.textContent !== prompt) ui.prompt.textContent = prompt;
    clock.textContent = format((now - start) / 1000);
  }
  function frame(now) {
    if (mode === "play") {
      tick(Math.max(0, Math.min(0.06, (now - last) / 1000)), now);
      draw();
    }
    last = now;
    requestAnimationFrame(frame);
  }
  ui.start.onclick = ui.again.onclick = play;
  ui.yes.onclick = () => dialogYes();
  ui.no.onclick = () => dialogNo();
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== "ControlLeft"))
      return;
    if (e.repeat) return;
    if (mode === "lobby" || mode === "end") {
      if (e.code === "Enter") play();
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
    if (e.code === "KeyB") stow();
    if (e.code === "KeyF") phone();
    if (e.code === "Escape") pause();
    if (e.code === "Space" && air === 0) {
      v = 2.1;
      sound(111, 55);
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
  ui.start.textContent = "Start run   →";
  requestAnimationFrame(frame);
}
run().catch((e) => {
  console.error(e);
  $("#failed").hidden = false;
  $("#failed").textContent =
    "The bakery needs WebGL 2. Open this file in Chrome or Safari with hardware acceleration enabled. " +
    e.message;
});
