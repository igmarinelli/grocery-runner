// Escalate only while the list is stalled. Checkout has its own urgency.
export function makePressure() {
  let last = 0,
    best = 0,
    beat = -1,
    stage = 0;
  return (elapsed, done, total) => {
    if (done > best) {
      best = done;
      last = elapsed;
      beat = -1;
      stage = 0;
    }
    const stall = elapsed - last;
    const next = done === total ? 0 : stall >= 25 ? 2 : stall >= 13 ? 1 : 0;
    const pulse =
      next === 2 ? Math.floor((stall - 25) / 0.66) : Math.floor(stall);
    const tick = next > 0 && (pulse !== beat || stage !== next);
    const remind = stage < 2 && next === 2;
    beat = pulse;
    stage = next;
    return { stage, tick, beat, remind };
  };
}
