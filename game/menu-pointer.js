// Pointer lock delivers relative motion to the canvas, even over HTML.
// Keep mouse options available without sending the desktop cursor outside
// the game. Keyboard-only players never see the in-game pointer.
export function menuPointer(dialog) {
  const pointer = document.createElement("div");
  pointer.id = "menuPointer";
  pointer.hidden = true;
  pointer.setAttribute("aria-hidden", "true");
  document.body.append(pointer);
  let x, y, hover, pressed, dirty = false;

  function reset() {
    pointer.hidden = true;
    hover?.classList.remove("aimed");
    pressed = hover = null;
    dirty = false;
  }
  function move(dx, dy) {
    if (!dx && !dy) return;
    if (pointer.hidden) {
      const rect = dialog.querySelector("section").getBoundingClientRect();
      x = rect.x + rect.width / 2;
      y = rect.y + rect.height / 2;
      pointer.hidden = false;
    }
    x = Math.max(0, Math.min(innerWidth - 1, x + dx));
    y = Math.max(0, Math.min(innerHeight - 1, y + dy));
    dirty = true;
  }
  function frame() {
    if (!dirty) return;
    dirty = false;
    const target = document.elementFromPoint(x, y)?.closest("button");
    const button = dialog.contains(target) ? target : null;
    if (hover !== button) {
      hover?.classList.remove("aimed");
      hover = button;
      hover?.classList.add("aimed");
    }
    pointer.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  }
  function scroll(event) {
    const target = pointer.hidden ? null : document.elementFromPoint(x, y);
    const panel = target?.closest(".thread, .tipChoices") ?? dialog;
    const scale = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? panel.clientHeight : 1;
    panel.scrollTop += event.deltaY * scale;
    dirty = !pointer.hidden;
  }
  return {
    move, reset, frame, scroll,
    press() { frame(); pressed = hover; },
    release() {
      frame();
      const button = pressed;
      pressed = null;
      if (button && button === hover) button.click();
    },
  };
}
