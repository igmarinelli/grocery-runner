// Escalate only while the list is stalled. Checkout has its own urgency.
export function makePressure() {
  let breathAt = 300,
    last = 0,
    best = 0,
    beat = -1,
    stage = 0;
  return (elapsed, done, total, left = Infinity) => {
    if (done > best) {
      best = done;
      last = elapsed;
      beat = -1;
      stage = 0;
    }
    const stall = elapsed - last;
    const next =
      left <= 30
        ? 2
        : left <= 60
          ? 1
          : done === total
            ? 0
            : stall >= 25
              ? 2
              : stall >= 13
                ? 1
                : 0;
    const breath = elapsed >= breathAt;
    if (breath) breathAt = elapsed + 14 + Math.random() * 12;
    const pulse =
      left <= 30
        ? Math.floor(elapsed / (left <= 10 ? 0.32 : 0.54))
        : next === 2
          ? Math.floor((stall - 25) / 0.66)
          : Math.floor(stall);
    const tick = next > 0 && (pulse !== beat || stage !== next);
    const remind = stage < 2 && next === 2 && done < total;
    beat = pulse;
    stage = next;
    return { stage, tick, beat, remind, breath };
  };
}
