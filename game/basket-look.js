// Browse the bottom shelf freely until the player looks past 60 degrees.
// Once carrying, measure the gesture from the product's actual shelf height.
export const openPitch = -1.07;
export const closePitch = -0.89;
export function carryThreshold(start) {
  // At eye level require a visible downward tilt. At a low shelf require
  // a short extra movement so picking an item never auto-packs it.
  // A fast upward sweep can hit the camera limit. Never use the ceiling
  // as the starting shelf for the next downward gesture.
  const shelf = Math.min(start, 0.55);
  return Math.max(-1.42, shelf - (shelf < -0.55 ? 0.13 : 0.19));
}
export function isBasketOpen(wasOpen, pitch, threshold = openPitch) {
  return pitch <= (wasOpen ? threshold + (closePitch - openPitch) : threshold);
}
// Keep the pointer in basket space. The basket moves left and shrinks
// when carrying, then recentres on a drop. Both states use the same dot.
export function basketPointer() {
  let x = 0, y = 0, pushX = 0, pushY = 0, last = -Infinity, entering = false;
  const clamp = value => Math.max(-1, Math.min(1, value));
  return {
    get x() { return x; },
    get y() { return y; },
    reset(now) {
      x = y = pushX = pushY = 0;
      last = now;
      entering = true;
    },
    transfer() {
      // Keep the spot, discard any pressure left over from the previous action.
      pushX = pushY = 0;
      entering = false;
    },
    move(dx, dy, halfWidth, halfHeight, now) {
      if (!dx && !dy) return true;
      if (now - last > 150) {
        pushX = pushY = 0;
        entering = false;
      }
      last = now;
      if (dy < 0) entering = false;
      // Pin the dot to the rim. Only continued outward travel exits.
      // Moving back inward must respond immediately, even after overshoot.
      const u = x + dx / halfWidth, v = y + dy / halfHeight;
      x = clamp(u);
      y = clamp(v);
      pushX = Math.abs(x) < 1 ? 0 : pushX + (u - x) * halfWidth;
      pushY = Math.abs(y) < 1 || entering ? 0 : pushY + (v - y) * halfHeight;
      const margin = Math.max(32, Math.min(68, halfWidth * 0.22));
      return Math.max(Math.abs(pushX), Math.abs(pushY)) < margin;
    },
  };
}
