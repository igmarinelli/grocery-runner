// Stall pressure follows progress. Deadline pressure follows the live
// countdown, so a stopwatch can restore a calmer mix immediately.
export function makePressure() {
  let breathAt = 0,
    last = 0,
    best = 0,
    beat = -1,
    stage = 0,
    previousStep = 0;
  return (elapsed, done, total, left = Infinity) => {
    if (done > best) {
      best = done;
      last = elapsed;
      beat = -1;
      stage = 0;
    }
    const stall = elapsed - last;
    const stalled = done === total ? 0 : stall >= 25 ? 2 : stall >= 13 ? 1 : 0;
    const next = Math.max(stalled, left < 60 ? 2 : left <= 120 ? 1 : 0);
    const step =
      left <= 10
        ? 0.29
        : left <= 30
          ? 0.39
          : left < 60
            ? 0.47
            : left <= 120
              ? 0.58
              : next === 2
                ? 0.66
                : 1;
    const pulse = Math.floor(elapsed / step);
    const tick =
      next > 0 && (pulse !== beat || step !== previousStep || stage !== next);
    const remind = stage < 2 && next === 2 && done < total;
    const breath = left < 60 && elapsed >= breathAt;
    if (breath) breathAt = elapsed + 7 + Math.random() * 5;
    previousStep = step;
    beat = pulse;
    stage = next;
    return { stage, tick, beat, remind, breath };
  };
}
