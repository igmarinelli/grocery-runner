// Bake each side of the room once. Short trains of glottal pulses excite two
// vowel resonances. No words, recordings or real-time per-person oscillators.
export function murmur(ctx, seconds, random = Math.random) {
  const hz = 8000,
    buf = ctx.createBuffer(1, hz * seconds, hz),
    data = buf.getChannelData(0);
  const vowels = [
    [440, 1150],
    [690, 1300],
    [340, 2200],
    [555, 1790],
    [365, 920],
  ];
  const tau = Math.PI * 2;
  for (let n = 0; n < 6; n++) {
    const pitch = (n % 2 ? 104 : 157) + random() * 56;
    const weight = 0.52 + random() * 0.48;
    let time = random() * 1.4;
    while (time < seconds) {
      const beats = 3 + Math.floor(random() * 7),
        rate = 0.122 + random() * 0.063;
      const cadence = random() > 0.77 ? 0.15 : -0.16;
      for (let j = 0; j < beats; j++) {
        const start = Math.floor(time * hz);
        const len = Math.floor(rate * (0.72 + random() * 0.64) * hz);
        const [low, high] = vowels[Math.floor(random() * vowels.length)];
        const f0 = pitch * (0.91 + random() * 0.18 + (cadence * j) / beats);
        const gain = weight * (0.58 + random() * 0.42);
        // Keep a little fricative noise in the attack, softening into a vowel.
        const breath = random() > 0.69 ? 0.36 : 0.05;
        const lowStep = 2 * Math.cos((tau * low) / hz) * 0.95;
        const highStep = 2 * Math.cos((tau * high) / hz) * 0.91;
        let a = 0,
          b = 0,
          c = 0,
          d = 0,
          phase = random();
        for (let i = 0; i < len; i++) {
          const u = i / len;
          phase += (f0 * (1 + cadence * u * 0.55)) / hz;
          const voiced = phase >= 1;
          if (voiced) phase--;
          const pulse =
            (voiced ? 1 : 0) + (random() - 0.5) * (u < 0.21 ? breath : 0.023);
          const f1 = lowStep * a - 0.95 * 0.95 * b + pulse;
          const f2 = highStep * c - 0.91 * 0.91 * d + pulse;
          b = a;
          a = f1;
          d = c;
          c = f2;
          const env = Math.min(1, u * 7, (1 - u) * 4);
          data[(start + i) % data.length] += gain * env * (a + 0.58 * c);
        }
        time += len / hz + 0.012 + random() * 0.035;
      }
      time += 0.32 + random() * 1.53;
    }
  }
  // Remove DC and low rumble from the pulse trains. Warm this filter with
  // the loop tail to avoid a click when the voices wrap around.
  let power = 0,
    bass = 0;
  for (let i = -256; i < data.length; i++) {
    const sample = data[i < 0 ? data.length + i : i];
    bass += 0.059 * (sample - bass);
    if (i >= 0) {
      data[i] = sample - bass;
      power += data[i] * data[i];
    }
  }
  const scale = 0.07 / Math.sqrt(power / data.length);
  for (let j = 0; j < data.length; j++) data[j] *= scale;
  return buf;
}
