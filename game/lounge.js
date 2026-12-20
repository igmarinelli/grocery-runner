// Five original guitar-pop arrangements. More bars at higher tempos keep every loop at 96 seconds.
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
const rate = 22050;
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
// The other scores are written as four-bar phrases. Each digit plays that
// major-scale degree for one eighth, "-" sustains it and "." is a rest.
// The chord shapes are relative to D, shifted with each song's melody.
const degrees = [null, 0, 2, 4, 5, 7, 9, 11, 12, 14];
function phrase(symbols, line, style = "verse") {
  const bars = line.split(" ");
  return symbols.split(" ").map((symbol, i) => {
    const notes = [];
    const bar = bars[i];
    for (let j = 0; j < bar.length; j++) {
      if (bar[j] === "-" || bar[j] === ".") continue;
      let end = j + 1;
      while (bar[end] === "-") end++;
      notes.push([j, 62 + degrees[bar[j]], (end - j) * 0.46]);
    }
    return { symbol, notes, style };
  });
}
function score(order, sections) {
  return [...order].flatMap((key) => sections[key]);
}
const catalog = [
  {
    title: "Green Lights",
    bpm: 120,
    transpose: 0,
    extraKick: 3,
    bars: form.map((symbol, i) => ({
      symbol,
      notes: melody[i],
      style:
        i >= 32 && i < 36
          ? "break"
          : (i >= 16 && i < 24) || i >= 40
            ? "hook"
            : "verse",
    })),
    patterns: rhythm,
    kicks: [0, 4],
    snare: [2, 6],
    bass: [
      [0, 0, 1.28],
      [3, 12, 0.35],
      [4, 0, 0.86],
      [6, 12, 0.8],
    ],
    chase: [12, 19, 12, 24, 19, 12, 19, 24],
    accents: [0, 3, 6],
    drive: [0, 4],
  },
  {
    // C major. Half-time backbeat, long open chords and fingerpicked answers.
    title: "Porch Light",
    bpm: 100,
    transpose: -2,
    gain: 1.04,
    bars: score("ABCDABECDF", {
      A: phrase("D Fsm G D", "3--.2-1- 5---..32 1--.4-6- 5---...."),
      B: phrase("Em G Bm A", ".2-3-4-. 6--5.4-. 3-..1-3- 2----.12"),
      C: phrase("G D A Bm", "6---5-4- 3-1-3.5. 7--5.2-. 3---..56", "hook"),
      D: phrase("G D Em A", "8---6.4. 5--3.1-. 2-4-6-4- 5----...", "hook"),
      E: phrase("Bm A G Em", "........ .5--7-5- 6---.... .2--4-6-", "break"),
      F: phrase("G A D D", "4-.6-8-. 7-.5-2-. 3---2-1- ........", "break"),
    }),
    patterns: [
      [
        [0, 1.9, 1],
        [4, 0.75, 0.73],
        [6, 0.86, 0.61],
      ],
      [
        [0, 1.34, 0.9],
        [3, 0.57, 0.72],
        [5, 1.27, 0.77],
      ],
      [
        [0, 1.43, 1],
        [3, 0.42, 0.67],
        [4, 0.88, 0.92],
        [6, 0.37, 0.71],
        [7, 0.41, 0.69],
      ],
      [[0, 2.88, 0.8]],
    ],
    picks: [1, 3, 5, 7],
    kicks: [0, 3, 6],
    snare: [4],
    bass: [
      [0, 0, 1.81],
      [4, 7, 0.82],
      [6, 12, 0.62],
    ],
    chase: [12, 12, 19, 24, 12, 19, 24, 19],
    accents: [1, 2, 5, 6],
    drive: [0, 3, 4, 7],
  },
  {
    // E-flat. Skipping offbeat upstrokes and a syncopated bass response.
    title: "Sidewalk",
    bpm: 110,
    transpose: 1,
    gain: 1.05,
    urgentGain: 0.96,
    bars: score("ABACDABEFCD", {
      A: phrase("G A D Bm", ".4.6-.4. .5-2..75 .3.5-.3. 1---...."),
      B: phrase("G A Fsm Bm", "..416-4. ..527-5. ..353-2. .1---..."),
      C: phrase("D Bm G A", ".8-5.3.5 .6-3.1.3 .4-6.8.6 .7-5-...", "hook"),
      D: phrase("D Bm G A", ".8-5.3.5 .6-3.1.3 .4.6.8-6 5--2-...", "hook"),
      E: phrase("Em Em G A", "2--....4 6--....2 4--....6 5---....", "break"),
      F: phrase("Bm Fsm G A", "13..6-3- 35..7-5- 46..8-6- 5-.5-.7."),
    }),
    patterns: [
      [
        [1, 0.28, 0.94],
        [3, 0.38, 0.72],
        [5, 0.32, 1],
        [7, 0.34, 0.86],
      ],
      [
        [1, 0.44, 0.89],
        [3, 0.27, 0.87],
        [4, 0.31, 0.72],
        [5, 0.4, 0.97],
        [7, 0.31, 0.76],
      ],
      [
        [0, 0.31, 1],
        [1, 0.37, 0.8],
        [3, 0.34, 1],
        [4, 0.39, 0.87],
        [5, 0.37, 0.9],
        [7, 0.42, 1],
      ],
      [
        [1, 0.37, 0.91],
        [5, 0.4, 0.89],
      ],
    ],
    kicks: [0, 3, 5],
    snare: [2, 6],
    bass: [
      [0, 0, 0.6],
      [2, 7, 0.31],
      [3, 12, 0.66],
      [5, 0, 0.65],
      [7, 7, 0.34],
    ],
    chase: [24, 12, 19, 12, 24, 19, 12, 19],
    accents: [0, 2, 3, 5, 7],
    drive: [0, 3, 5, 6],
  },
  {
    // E major. Short stop-time riffs, power chords and a four-on-the-floor lift.
    title: "High Five",
    bpm: 130,
    transpose: 2,
    floorKick: true,
    bars: score("ABCDABEFGCDCD", {
      A: phrase("Bm G D D", "33..16-. 44..16-. 55..13-. ....5-3-"),
      B: phrase("Bm G A A", "66..31-. 44..61-. 25..27-. ....2-5-"),
      C: phrase("G A D Bm", "6-6.48-- 7-7.52-- 3-5-8--5 6---.531", "hook"),
      D: phrase("G A D D", "6-6.48-- 7-7.52-- 3-5-8--5 8---....", "hook"),
      E: phrase("G A Bm Bm", "1--..... 2--..... 3--..... ..13.6-.", "break"),
      F: phrase("G A Bm D", "4--..... 5--..... 6--..3-. 5--..3-.", "break"),
      G: phrase("Em Fsm G A", "2-2-4-4- 3-3-5-5- 4-4-6-6- 5-5-7-7-"),
    }),
    patterns: [
      [
        [0, 0.37, 1],
        [1, 0.4, 0.87],
        [4, 0.47, 0.86],
        [5, 0.67, 0.95],
      ],
      [
        [0, 0.4, 0.98],
        [1, 0.42, 0.86],
        [4, 0.78, 0.99],
        [7, 0.36, 0.78],
      ],
      [
        [0, 0.9, 1],
        [2, 0.89, 0.82],
        [4, 0.51, 1],
        [5, 0.75, 0.75],
        [7, 0.38, 0.81],
      ],
      [[0, 1.31, 1]],
    ],
    kicks: [0, 1, 4, 5],
    snare: [2, 6],
    bass: [
      [0, 0, 0.38],
      [1, 0, 0.65],
      [4, 0, 0.41],
      [5, 7, 0.68],
    ],
    chase: [12, 19, 24, 19, 12, 19, 24, 31],
    accents: [0, 1, 4, 5],
    drive: [0, 2, 4, 6],
  },
  {
    // F major. A fast, rolling 3+3+2 groove with a low answering line.
    title: "Cherry Soda",
    bpm: 140,
    transpose: 3,
    gain: 0.9,
    bars: score("ABCDBAEFCDGHCD", {
      A: phrase("D G A G", "5-33-21- 4-66-54- 2-55-72- 4--6--1-"),
      B: phrase("D G Em A", "1-33-55- 4-66-88- 6-44-22- 5---..32"),
      C: phrase("Bm D G D", "6--3--6- 8--5--3- 4--6--8- 5-3-1-35", "hook"),
      D: phrase("Em Bm G A", "4--2--4- 6--3--1- 4--6--8- 7-5-2-57", "hook"),
      E: phrase("G D A Bm", "4..1..4. 3..1..3. 2..5..2. 1..3..6.", "break"),
      F: phrase("G D A A", "..64..41 ..53..31 ..52..27 5----..."),
      G: phrase("Em Bm Em Bm", "2---.... .3--1-.. 4---.... .6--3-..", "break"),
      H: phrase("G G A A", "1--4--6- 8--6--4- 2--5--7- 5--2--5-"),
    }),
    patterns: [
      [
        [0, 1.21, 0.97],
        [3, 1.26, 0.95],
        [6, 0.89, 0.93],
      ],
      [
        [0, 0.68, 1],
        [2, 0.35, 0.68],
        [3, 1.26, 0.9],
        [6, 0.75, 1],
      ],
      [
        [0, 0.84, 1],
        [2, 0.37, 0.71],
        [3, 0.82, 1],
        [5, 0.34, 0.68],
        [6, 0.88, 1],
      ],
      [
        [0, 0.76, 1],
        [3, 0.82, 0.78],
        [6, 0.74, 0.72],
      ],
    ],
    picks: [2, 5, 7],
    kicks: [0, 3, 6],
    snare: [2, 6],
    bass: [
      [0, 0, 1.21],
      [3, 7, 1.21],
      [6, 12, 0.8],
    ],
    chase: [12, 19, 24, 12, 19, 24, 19, 12],
    accents: [0, 3, 6],
    drive: [0, 3, 6],
  },
];
export function chooseTrack(previous, random = Math.random) {
  const count = catalog.length;
  const skip = Number.isInteger(previous) && previous >= 0 && previous < count;
  const chosen = Math.floor(random() * (count - (skip ? 1 : 0)));
  return skip && chosen >= previous ? chosen + 1 : chosen;
}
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

export async function lounge(ctx, pause, index = 0) {
  const song = catalog[index];
  const beat = 60 / song.bpm,
    bar = 4 * beat;
  const size = Math.round(rate * bar * song.bars.length);
  const buffer = ctx.createBuffer(2, size, rate);
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  const suspense = ctx.createBuffer(1, size, rate);
  const pulse = suspense.getChannelData(0);
  let seed = 903 + index;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { kick, snare, hat } = kit(random);
  if (pause) await pause();
  const bank = new Map();
  function note(kind, key) {
    const id = kind + key;
    if (!bank.has(id)) bank.set(id, instrument(kind, key));
    return bank.get(id);
  }
  // Release tails wrap through the first bar, including the room reflections.
  function hit(wave, time, beats, level, pan = 0, target = null) {
    level *= target ? (song.urgentGain ?? 1) : (song.gain ?? 1);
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
  for (let i = 0; i < song.bars.length; i++) {
    const when = i * bar;
    const { symbol, notes, style } = song.bars[i];
    const [root, ...strings] = chords[symbol].map(
      (key) => key + song.transpose,
    );
    const hook = style === "hook",
      bridge = style === "break";
    const at = (eighth) => when + (eighth * beat) / 2;
    const pattern = song.patterns[bridge ? 3 : hook ? 2 : i % 2];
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
    if (song.picks && !hook && i !== song.bars.length - 1) {
      for (const [n, step] of song.picks.entries())
        hit(
          note("guitar", strings.at(-1 - (n % 3))),
          at(step),
          0.8,
          0.052,
          0.46,
        );
    }
    for (const [step, degree, len] of notes) {
      const key = degree + song.transpose;
      const time = at(step) + 0.008;
      hit(note("lead", key), time, len, 0.062, 0.23);
      hit(note("lead", key), time + 0.375, len, 0.009, -0.48);
    }
    const bass = bridge
      ? [
          [0, 0, 1.8],
          [4, 0, 0.86],
          [6, 7, 0.65],
        ]
      : song.bass;
    for (const [step, interval, length] of bass) {
      hit(
        note("bass", root + interval),
        at(step),
        length,
        interval ? 0.083 : 0.115,
      );
    }
    const kicks = bridge
      ? [0]
      : hook && song.floorKick
        ? song.drive
        : song.kicks;
    for (const step of kicks)
      hit(kick, at(step), 0.58, step === 0 ? 0.195 : 0.15);
    if (song.extraKick && (hook || i % 4 === 3))
      hit(kick, at(song.extraKick), 0.43, 0.114);
    if (i % 8 === 7) hit(snare, at(7), 0.32, 0.122, 0.16);
    for (const step of bridge ? [4] : song.snare) {
      hit(snare, at(step) + 0.006, 0.56, 0.175, 0.03);
      if (hook) hit(snare, at(step) + 0.024, 0.36, 0.079, -0.32);
    }

    // The opening bars also synthesize most of the instrument samples.
    // Yield before and after the first few chase parts while the cache fills.
    if (pause && i < 2) await pause();
    // Same chord and downbeat as the main cue. Tighter eighth-note bass
    // and a climbing muted riff carry the pressure through any crossfade.
    for (let j = 0; j < 8; j++) {
      const time = at(j);
      const off = j % 2;
      if (!bridge || off)
        hit(hat, time + random() * 0.004, 0.22, off ? 0.051 : 0.033, 0.36);
      const key = root + song.chase[j];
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
      if (song.drive.includes(j)) hit(kick, time, 0.53, 0.16, 0, pulse);
      if (j % 4 === 2) hit(snare, time, 0.47, 0.15, 0, pulse);
      if (song.accents.includes(j)) {
        const pitch = strings.at(song.accents.indexOf(j) % 2 ? -1 : -2);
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
    if (pause && (i < 3 || i % 2 === 1)) await pause();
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
  return { music: buffer, suspense, title: song.title, bpm: song.bpm };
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
