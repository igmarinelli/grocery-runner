// Pickups extend the deadline. Scoring and personal bests use elapsed time.
export function remainingSeconds(elapsed, extraMinutes = 0) {
  return Math.max(0, 300 + 60 * extraMinutes - Math.max(0, elapsed));
}
export function timeLabel(remaining) {
  const t = Math.ceil(remaining);
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
}
