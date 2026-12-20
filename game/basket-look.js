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
export function inBasket(x, y, height) {
  // Physical rim plus a small allowance beyond the four rows of items.
  return (
    Math.abs(x) < height * 0.302 && y > -height * 0.195 && y < height * 0.256
  );
}
