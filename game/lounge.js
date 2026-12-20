// "Green Lights" — 48 bars of original guitar pop in D, 120 BPM.
// Render once in small chunks. Both arrangements run on the audio clock,
// so the last-minute switch can land anywhere in the song.
export const roomMix = {
  music: 0.15,
  suspense: 0.158,
  transition: 0.46,
  voices: [0.01, 0.009],
  air: 0.006,
  scanner: 0.003,
  bag: 0.006,
};
const rate = 22050,
  beat = 0.5,
  bar = beat * 4;
// Bass note followed by guitar strings in picking order.
const chords = {
  D: [38, 50, 57, 62, 66],
  G: [31, 43, 50, 55, 59, 62, 67],
  A: [33, 45, 52, 57, 61, 64],
  Bm: [35, 47, 54, 59, 62, 66],
  Em: [28, 40, 47, 52, 55, 59, 64],
  Fsm: [30, 42, 49, 54, 57, 61, 66],
};
const form = [
  "D A Bm G D G Bm A",
  "Em G D A Em G Bm A",
  "D G Bm A D G Em A",
  "D A Bm G D G Bm A",
  "Bm Fsm G D Em G Bm A",
  "D G Bm A D G Em A",
].flatMap((line) => line.split(" "));

// Picked electric hook. Leave room between the call and response.
// Each tuple gives the eighth-note position, MIDI pitch and duration in beats.
const verse = [
  [
    [1, 66, 0.35],
    [2, 69, 0.66],
    [4, 66, 0.37],
    [5, 64, 0.45],
    [6, 62, 1.15],
  ],
  [],
  [
    [1, 66, 0.4],
    [2, 71, 0.8],
    [5, 69, 0.4],
    [6, 66, 0.66],
  ],
  [
    [0, 67, 1.2],
    [3, 62, 0.79],
  ],
  [
    [1, 66, 0.4],
    [2, 69, 0.68],
    [4, 66, 0.35],
    [5, 64, 0.46],
    [6, 62, 0.9],
  ],
  [
    [2, 67, 0.72],
    [4, 71, 0.48],
    [5, 69, 0.6],
  ],
  [
    [0, 66, 0.86],
    [3, 62, 0.39],
    [4, 66, 1.15],
  ],
  [[0, 64, 1.28]],
];
const lift = [
  [],
  [
    [3, 62, 0.45],
    [4, 67, 0.65],
    [6, 71, 0.72],
  ],
  [[0, 69, 1.52]],
  [
    [4, 64, 0.35],
    [5, 66, 0.43],
    [6, 69, 0.68],
  ],
  [
    [0, 67, 0.58],
    [3, 64, 0.4],
    [4, 67, 1.17],
  ],
  [
    [2, 67, 0.48],
    [3, 69, 0.4],
    [4, 71, 1.22],
  ],
  [
    [0, 74, 0.91],
    [2, 71, 0.5],
    [4, 66, 0.89],
  ],
  [
    [0, 69, 1.58],
    [6, 64, 0.4],
    [7, 66, 0.36],
  ],
];
const chorus = [
  [
    [0, 69, 0.62],
    [2, 69, 0.37],
    [3, 74, 1.28],
    [6, 71, 0.33],
    [7, 69, 0.44],
  ],
  [
    [0, 67, 1.15],
    [3, 69, 0.4],
    [4, 71, 0.84],
  ],
  [
    [0, 66, 0.64],
    [2, 66, 0.39],
    [3, 71, 1.15],
    [6, 69, 0.75],
  ],
  [
    [0, 64, 0.86],
    [2, 61, 0.38],
    [3, 64, 0.81],
  ],
  [
    [0, 69, 0.61],
    [2, 69, 0.36],
    [3, 74, 1.29],
    [6, 76, 0.76],
  ],
  [
    [0, 74, 0.74],
    [2, 71, 0.37],
    [3, 69, 0.41],
    [4, 67, 0.84],
  ],
  [
    [0, 64, 0.63],
    [2, 67, 0.42],
    [3, 71, 0.91],
    [6, 67, 0.77],
  ],
  [
    [0, 69, 1.45],
    [4, 64, 0.56],
    [6, 61, 0.67],
  ],
];
const melody = [
  ...verse,
  ...lift,
  ...chorus,
  verse[4],
  [],
  verse[2],
  verse[5],
  verse[0],
  verse[3],
  verse[6],
  verse[7],
  [],
  [],
  [
    [2, 59, 0.7],
    [5, 62, 0.87],
  ],
  [[0, 57, 1.23]],
  ...lift.slice(4),
  ...chorus,
];
// Strum patterns. Short strokes are palm muted. Upstrokes catch only
// the higher strings, with the pick moving in the opposite direction.
const rhythm = [
  [
    [0, 1.22, 1],
    [3, 0.38, 0.68],
    [4, 0.45, 0.83],
    [5, 0.82, 0.64],
    [7, 0.36, 0.57],
  ],
  [
    [0, 0.63, 1],
    [2, 0.35, 0.76],
    [3, 0.76, 0.76],
    [5, 0.38, 0.7],
    [6, 0.76, 0.85],
  ],
  [
    [0, 0.75, 1],
    [2, 0.39, 0.87],
    [3, 0.78, 0.87],
    [5, 0.44, 0.75],
    [6, 0.46, 0.97],
    [7, 0.34, 0.7],
  ],
  [
    [0, 2.96, 0.91],
    [6, 0.72, 0.62],
  ],
];
const tau = Math.PI * 2;
function instrument(kind, midi) {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  const bass = kind === "bass",
    lead = kind === "lead";
  const samples = new Float32Array(Math.round(rate * (bass ? 0.95 : 1.54)));
  // A pair of slightly detuned strings with a quick metallic pick attack.
  // High partials roll off much faster than the ringing body.
  const partials = bass
    ? [
        [1, 1, 1.55],
        [2, 0.45, 2.6],
        [3, 0.17, 4],
        [4, 0.09, 8],
      ]
    : lead
      ? [
          [1, 0.9, 1.43],
          [1.003, 0.26, 2.1],
          [2, 0.35, 3.4],
          [3.002, 0.22, 4.3],
          [4, 0.08, 7],
          [6.018, 0.08, 20],
        ]
      : [
          [1, 0.78, 2.84],
          [0.996, 0.29, 3.8],
          [2.002, 0.5, 4.1],
          [3.004, 0.36, 5.3],
          [4.007, 0.14, 8],
          [5.013, 0.08, 13],
          [7.03, 0.15, 17],
          [9.07, 0.083, 29],
          [11.11, 0.069, 43],
        ];
  for (const [multiple, amp, decay] of partials) {
    const freq = (tau * hz * multiple) / rate;
    const c = 2 * Math.cos(freq),
      fall = Math.exp(-decay / rate);
    let b = -Math.sin(freq),
      a = 0,
      gain = amp;
    for (let i = 0; i < samples.length; i++) {
      samples[i] += gain * a;
      const next = c * a - b;
      b = a;
      a = next;
      gain *= fall;
    }
  }
  return samples;
}
function kit(random) {
  const noise = (duration) =>
    Float32Array.from(
      { length: Math.round(duration * rate) },
      () => random() * 2 - 1,
    );
  const kick = noise(0.32),
    snare = noise(0.33),
    hat = noise(0.145);
  let low = 0,
    sub = 0;
  for (let i = 0; i < kick.length; i++) {
    const t = i / rate;
    kick[i] =
      Math.sin(tau * (52 * t + 2.25 * (1 - Math.exp(-31 * t)))) *
      Math.exp(-16 * t);
  }
  for (let i = 0; i < snare.length; i++) {
    const t = i / rate;
    low += 0.59 * (snare[i] - low);
    sub += 0.093 * (low - sub);
    snare[i] = (low - sub + 0.34 * Math.sin(tau * 191 * t)) * Math.exp(-17 * t);
  }
  for (let i = hat.length - 1; i > 0; i--)
    hat[i] = (hat[i] - hat[i - 1]) * 0.36 * Math.exp((-42 * i) / rate);
  return { kick, hat, snare };
}

export async function lounge(ctx, pause) {
  const size = rate * bar * form.length;
  const buffer = ctx.createBuffer(2, size, rate);
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  const suspense = ctx.createBuffer(1, size, rate);
  const pulse = suspense.getChannelData(0);
  let seed = 903;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { kick, snare, hat } = kit(random);
  const bank = new Map();
  function note(kind, key) {
    const id = kind + key;
    if (!bank.has(id)) bank.set(id, instrument(kind, key));
    return bank.get(id);
  }
  // Release tails wrap through the first bar, including the room reflections.
  function hit(wave, time, beats, level, pan = 0, target = null) {
    const length = Math.min(wave.length, Math.round(beats * beat * rate));
    const attack = Math.min(0.003 * rate, length * 0.042);
    const release = Math.min(0.133 * rate, length * 0.36);
    const l = level * Math.sqrt(1 - pan),
      r = level * Math.sqrt(1 + pan);
    let index = Math.round(time * rate) % size;
    for (let i = 0; i < length; i++) {
      const s = wave[i] * Math.min(1, i / attack, (length - i) / release);
      if (target) target[index] += s * level;
      else {
        left[index] += s * l;
        right[index] += s * r;
      }
      if (++index === size) index = 0;
    }
  }
  for (let i = 0; i < form.length; i++) {
    const when = i * bar;
    const [root, ...strings] = chords[form[i]];
    const hook = (i >= 16 && i < 24) || i >= 40;
    const bridge = i >= 32 && i < 36;
    const at = (eighth) => when + (eighth * beat) / 2;
    const pattern = rhythm[bridge ? 3 : hook ? 2 : i % 2];
    for (const [step, length, velocity] of pattern) {
      const up = step % 2;
      const stroke = up ? strings.slice(-3).reverse() : strings;
      for (const [n, pitch] of stroke.entries()) {
        const time = at(step) + n * (up ? 0.004 : 0.0065) + random() * 0.003;
        hit(
          note("guitar", pitch),
          time,
          length,
          velocity * (0.041 + 0.005 * random()),
          -0.35,
        );
        if (hook)
          hit(
            note("guitar", pitch),
            time + 0.018,
            length,
            velocity * 0.023,
            0.69,
          );
      }
    }
    for (const [step, key, len] of melody[i]) {
      const time = at(step) + 0.008;
      hit(note("lead", key), time, len, 0.062, 0.23);
      hit(note("lead", key), time + 0.375, len, 0.009, -0.48);
    }
    hit(note("bass", root), when, bridge ? 1.79 : 1.28, 0.115);
    if (!bridge) hit(note("bass", root + 12), at(3), 0.35, 0.078);
    hit(note("bass", root), at(4), 0.86, 0.108);
    hit(note("bass", root + (i % 2 ? 7 : 12)), at(6), 0.8, 0.085);
    hit(kick, when, 0.58, 0.195);
    if (!bridge) hit(kick, at(4), 0.56, 0.156);
    if (hook || i % 4 === 3) hit(kick, at(3), 0.43, 0.114);
    if (i % 8 === 7) hit(snare, at(7), 0.32, 0.122, 0.16);
    for (const step of bridge ? [4] : [2, 6]) {
      hit(snare, at(step) + 0.006, 0.56, 0.175, 0.03);
      if (hook) hit(snare, at(step) + 0.024, 0.36, 0.079, -0.32);
    }

    // Same chord and downbeat as the main cue. Tighter eighth-note bass
    // and a climbing muted riff carry the pressure through any crossfade.
    for (let j = 0; j < 8; j++) {
      const time = at(j);
      const off = j % 2;
      if (!bridge || off)
        hit(hat, time + random() * 0.004, 0.22, off ? 0.051 : 0.033, 0.36);
      const key = root + [12, 19, 12, 24, 19, 12, 19, 24][j];
      hit(
        note("bass", root + (j === 7 ? 7 : 0)),
        time,
        0.36,
        off ? 0.071 : 0.108,
        0,
        pulse,
      );
      hit(note("guitar", key), time, 0.32, off ? 0.04 : 0.063, 0, pulse);
      hit(hat, time, 0.22, off ? 0.06 : 0.039, 0, pulse);
      if (j % 4 === 0) hit(kick, time, 0.53, 0.16, 0, pulse);
      if (j % 4 === 2) hit(snare, time, 0.47, 0.15, 0, pulse);
      if (j === 0 || j === 3 || j === 6) {
        const pitch = strings.at(j === 3 ? -1 : -2);
        hit(
          note("lead", pitch),
          time,
          i % 4 === 3 ? 0.32 : 0.87,
          0.042,
          0,
          pulse,
        );
      }
    }
    if (pause && i % 2 === 1) await pause();
  }
  // Short, diffuse stereo room. Read unmodified samples so the final
  // reflection in the loop flows directly into its pickup.
  const taps = [
    [0.023, 0.095],
    [0.061, 0.071],
    [0.103, 0.054],
    [0.151, 0.041],
    [0.228, 0.029],
  ];
  const prefix = Math.round(rate * 0.25);
  const endL = left.slice(-prefix),
    endR = right.slice(-prefix);
  for (const tap of taps) tap[0] = Math.round(rate * tap[0]);
  for (let end = size; end > 0;) {
    const start = Math.max(0, end - rate * 6);
    for (let i = end - 1; i >= start; i--) {
      for (let j = 0; j < taps.length; j++) {
        const pos = i - taps[j][0],
          amount = taps[j][1];
        left[i] += (pos < 0 ? endR[prefix + pos] : right[pos]) * amount;
        right[i] +=
          (pos < 0 ? endL[prefix + pos] : left[pos]) *
          amount *
          (j % 2 ? -0.75 : 0.95);
      }
    }
    end = start;
    if (pause) await pause();
  }
  return { music: buffer, suspense };
}

// A descending minor figure. The last note scoops down with a soft,
// brassy wobble, like a muted horn answering the guitar.
export function gameOverClip(ctx) {
  const cue = ctx.createBuffer(1, Math.round(rate * 1.35), rate);
  const data = cue.getChannelData(0);
  for (const [offset, key, length] of [
    [0, 67, 0.22],
    [0.17, 63, 0.205],
    [0.333, 60, 0.225],
    [0.57, 55, 0.755],
  ]) {
    const freq = 440 * 2 ** ((key - 69) / 12);
    const horn = key === 55;
    let phase = 0;
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate,
        u = t / length;
      const bend = horn
        ? 1 - 0.272 * u * u + 0.013 * u * Math.sin(tau * 5 * t)
        : 1 - 0.031 * u;
      phase += (tau * freq * bend) / rate;
      const env =
        Math.min(1, t / 0.011, (length - t) / 0.088) *
        Math.exp(-u * (horn ? 1.12 : 2.6));
      const body =
        Math.sin(phase) +
        (horn ? 0.44 : 0.21) * Math.sin(2 * phase) +
        0.12 * Math.sin(3 * phase);
      data[Math.round(offset * rate) + i] += 0.071 * env * body;
    }
  }
  return cue;
}
