// A deliberate tilt reveals the basket. Normal shelf browsing and aiming at
// low stock stay in the store view until the player looks past 60 degrees.
export const openPitch = -1.07;
export const carryingPitch = -0.94;
export const closePitch = -0.89;
export function isBasketOpen(wasOpen, pitch, carrying = false) {
  return pitch <= (wasOpen ? closePitch : carrying ? carryingPitch : openPitch);
}
export function inBasket(x, y, height) {
  // Physical rim plus a small allowance beyond the four rows of items.
  return (
    Math.abs(x) < height * 0.302 && y > -height * 0.195 && y < height * 0.256
  );
}
