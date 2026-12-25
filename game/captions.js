import { Vector3, MathUtils } from "three";

// Project above the speaker's crown with the actual gameplay or portrait
// camera. Keep a passing voice readable even as we turn away from it.
export function makeCaptions() {
  const caption = document.createElement("div");
  caption.id = "chatter";
  caption.hidden = true;
  caption.setAttribute("role", "status");
  document.body.append(caption);
  const point = new Vector3();
  const hud = ["clock", "guide", "message"].map(id => document.getElementById(id));
  const list = document.getElementById("list");
  let speaker, until = 0;
  function clear() {
    speaker = null;
    caption.hidden = true;
  }
  function say(text, source, duration = 3100) {
    speaker = source;
    until = performance.now() + duration;
    caption.textContent = text;
    caption.hidden = false;
  }
  function active(source) {
    return !!speaker && (!source || speaker === source) && performance.now() < until;
  }
  function frame(camera, mode, now, inBasket) {
    if (!speaker) return;
    if (now >= until || !["play", "meat", "pay"].includes(mode)) return clear();
    // A passing voice can outlast the turn into the basket. Keep its
    // caption below the timer while the groceries fill the screen.
    if (inBasket && mode === "play") {
      const clock = hud[0].getBoundingClientRect();
      caption.style.transform = "translate3d(" + Math.round(clock.left) + "px," +
        Math.round(clock.bottom + 8) + "px,0)";
      return;
    }
    point.copy(speaker.position ?? speaker);
    point.y += 1.98 * (speaker.scale?.y ?? 1);
    point.applyMatrix4(camera.matrixWorldInverse);
    const behind = point.z >= -0.05;
    if (!behind) point.applyMatrix4(camera.projectionMatrix);
    const w = innerWidth, h = innerHeight;
    const clamp = MathUtils.clamp;
    let x = behind ? (point.x < 0 ? 0 : w) : (1 + point.x) * w / 2;
    let y = behind ? h * 0.41 : (1 - point.y) * h / 2;
    const half = caption.offsetWidth / 2, height = caption.offsetHeight;
    if (mode === "play") {
      // Avoid covering the clock, notifications or grocery list.
      const bounds = list.getBoundingClientRect();
      let right = w - 12;
      if (y - height < bounds.bottom + 8) right = bounds.left - 10;
      if (right < 2 * half + 12) {
        y = Math.max(y, bounds.bottom + height + 12);
        right = w - 12;
      }
      x = clamp(x, half + 12, right - half);
      // When looking down at the counter, keep the caption high enough
      // to leave the face clear. Only move down for a visible HUD element.
      let minY = 12 + height;
      for (const element of hud) {
        if (element.hidden) continue;
        const rect = element.getBoundingClientRect();
        if (x + half > rect.left && x - half < rect.right)
          minY = Math.max(minY, rect.bottom + height + 8);
      }
      y = clamp(y, Math.min(h * 0.4, minY), h * 0.59);
    } else {
      const right = w > h ? w * 0.56 : w;
      x = clamp(x, half + 12, right - half - 12);
      y = clamp(y, height + 14, h * 0.33);
    }
    caption.style.transform = "translate3d(" + Math.round(x-half) + "px," +
      Math.round(y-height) + "px,0)";
  }
  return { frame, say, active, clear };
}
