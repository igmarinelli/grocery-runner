// Fixed shoe samples give every step a bounded peak. Soften the heel strike,
// then blend in a short toe scuff with two stages of low-pass filtering.
export function footfall(ctx, variant) {
  const rate = 22050;
  const buffer = ctx.createBuffer(1, Math.round(rate * 0.16), rate);
  const samples = buffer.getChannelData(0);
  let seed = 113 + 83 * variant;
  let first = 0,
    second = 0,
    phase = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    seed = (seed * 16807) % 2147483647;
    first += 0.17 * (seed / 1073741824 - 1 - first);
    second += 0.17 * (first - second);
    phase +=
      ((2 * Math.PI) / rate) * (57 + variant * 2 + 53 * Math.exp(-t * 29));
    const heel = Math.sin(phase) * Math.exp(-36 * t);
    const scuff =
      second *
      (1.16 * Math.exp(-28 * t) +
        0.89 * Math.exp(-((t - 0.05) ** 2) / 0.00034));
    const fade = Math.min(
      1,
      t / 0.011,
      (samples.length - 1 - i) / (0.024 * rate),
    );
    samples[i] = (heel + scuff) * fade;
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.036 / peak;
  return buffer;
}
