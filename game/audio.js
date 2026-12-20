import { speechMotion } from "./expression.js";
// The store soundscape starts after the first gesture. All sounds are generated locally or bundled.
export function makeAudio(ctx) {
  const master = ctx.createGain();
  master.connect(ctx.destination);
  let muted = false;
  let clip,voice;
  function stopSpeech() {
    voice?.stop();
    if (clip) {
      clip.pause();
      clip = null;
    }
    window.speechSynthesis?.cancel();
  }
  function speak(i, text, speaker) {
    if (muted || document.hidden) return;
    stopSpeech();
    const cue=voice=i===8?{start(){},end(){},stop(){}}:speechMotion(i,text);
    function fallback() {
      if (!window.speechSynthesis || muted || document.hidden) return;
      const u = new SpeechSynthesisUtterance(text);
      const voices = speechSynthesis
        .getVoices()
        .filter((v) => v.lang.startsWith("en"));
      u.voice =
        voices.find((v) =>
          [/Alex|Daniel|David/, /Samantha|Zira|Karen/, /Aaron|Tom|Oliver/][
            speaker
          ].test(v.name),
        ) ||
        voices[speaker] ||
        null;
      u.lang = "en-US";
      u.pitch = [0.91, 1.06, 1.01][speaker];
      u.volume = 0.72;
      u.onstart=cue.start;u.onend=cue.end;
      speechSynthesis.speak(u);
    }
    if (__MARKET__ && __SPEECH__[i]) {
      clip = new Audio(__SPEECH__[i]);
      clip.setAttribute("aria-label",text);clip.onplaying=cue.start;clip.onended=cue.end;
      clip.volume = 0.74;
      clip.play().catch(fallback);
    } else fallback();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSpeech();
  });
  const volume = () =>
    master.gain.setTargetAtTime(
      muted || document.hidden ? 0 : 1,
      ctx.currentTime,
      0.025,
    );
  document.addEventListener("visibilitychange", volume);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function play(source, when, peak, attack, length, output = master) {
    const gain = ctx.createGain();
    source.connect(gain);
    gain.connect(output);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, when + length);
    source.start(when);
    source.stop(when + length + 0.01);
  }
  function tone(start, end, seconds = 0.12, level = 0.045, delay = 0) {
    const t = ctx.currentTime + delay,
      osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + seconds);
    play(osc, t, level, 0.008, seconds);
  }
  function rustle(freq, level, length, delay = 0) {
    const band = ctx.createBiquadFilter(),
      source = ctx.createBufferSource();
    band.type = "bandpass";
    band.frequency.value = freq;
    band.Q.value = 0.75;
    band.connect(master);
    source.buffer = noise;
    source.playbackRate.value = 0.83 + 0.36 * Math.random();
    play(source, ctx.currentTime + delay, level, 0.012, length, band);
  }
  function touch() {
    for (let i = 0; i < 5; i++)
      rustle(
        1100 + Math.random() * 2400,
        0.046 - i * 0.006,
        0.09 + Math.random() * 0.09,
        i * 0.033,
      );
    rustle(390, 0.11, 0.21);
  }
  function drop(delay) {
    rustle(420, 0.21, 0.23, delay);
    tone(176, 63, 0.18, 0.072, delay);
    tone(480, 394, 0.095, 0.023, delay + 0.043);
    rustle(1730, 0.048, 0.12, delay + 0.076);
  }
  function step(rush) {
    tone(109 + Math.random() * 12, 54, 0.125, 0.032 + rush * 0.016);
    rustle(320, 0.105, 0.17);
    rustle(1170, 0.026, 0.13, 0.025);
  }
  function ticking(level,beat) {
    if(muted || document.hidden)return;
    const gain=level===1?.018:.032;
    tone(beat%2?1240:950,535,.055,gain);
    rustle(1950,gain*.65,.042);
    if(level===2) tone(107,62,.14,.036);
  }
  function ping() {
    for (const [hz, offset, level, len] of [
      [830.61, 0, 0.101, 0.48],
      [1661.22, 0, 0.02, 0.22],
      [1244.51, 0.067, 0.088, 0.68],
      [2494, 0.069, 0.012, 0.27],
    ]) {
      const start = ctx.currentTime + 0.015 + offset,
        osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(hz * 0.979, start);
      osc.frequency.exponentialRampToValueAtTime(hz, start + 0.027);
      play(osc, start, level, 0.007, len);
    }
  }
  const store = ctx.createGain();
  store.connect(master);
  store.gain.value = 0;
  function loop(buffer, frequency, level, pan, rate = 1) {
    const sound = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      panner = ctx.createStereoPanner(),
      gain = ctx.createGain();
    sound.buffer = buffer;
    sound.loop = true;
    sound.playbackRate.value = rate;
    filter.type = "lowpass";
    filter.frequency.value = frequency;
    gain.gain.value = level;
    panner.pan.value = pan;
    sound.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(store);
    sound.start();
  }
  // Many quiet, overlapping syllables with different pitch and vowel envelopes.
  // Bake once into a short low-rate loop to keep synthesis off the render path.
  function crowd() {
    const rate = 8000,
      buf = ctx.createBuffer(1, rate * 16, rate),
      out = buf.getChannelData(0);
    for (let person = 0; person < 14; person++) {
      const base = 95 + Math.random() * 135;
      for (let t = Math.random(); t < 16;) {
        const dur = 0.115 + Math.random() * 0.21,
          len = Math.floor(rate * dur);
        const f0 = base * (0.87 + 0.28 * Math.random()),
          pitch = Math.random() * 0.27 - 0.135;
        const harm = Math.round((360 + 500 * Math.random()) / f0);
        let phase = 0;
        for (let i = 0; i < len; i++) {
          const u = i / len;
          phase += (2 * Math.PI * f0 * (1 + pitch * u)) / rate;
          const env = 4 * u * (1 - u);
          out[(Math.floor(rate * t) + i) % out.length] +=
            env *
            env *
            (0.038 * Math.sin(phase) +
              0.055 * Math.sin(harm * phase) +
              0.025 * Math.sin((harm + 1) * phase) +
              0.014 * (Math.random() - 0.5));
        }
        t += dur + (Math.random() < 0.28 ? 0.38 + 1.23 * Math.random() : 0.025);
      }
    }
    return buf;
  }
  function ambient() {
    loop(noise, 610, 0.067, 0);
    const voices = crowd();
    loop(voices, 1280, 0.058, -0.64);
    loop(voices, 1050, 0.061, 0.55, 0.894);
    store.gain.setTargetAtTime(1, ctx.currentTime, 0.55);
    function scanner() {
      if (!document.hidden) {
        const osc = ctx.createOscillator();
        osc.frequency.value = 1410;
        play(osc, ctx.currentTime, 0.004, 0.015, 0.17, store);
      }
      setTimeout(scanner, 4500 + Math.random() * 7300);
    }
    setTimeout(scanner, 3350);
  }
  volume();
  setTimeout(ambient, 90);
  return {
    speak,
    tone,
    touch,
    drop,
    step,
    ping,
    ticking,
    toggle() {
      muted = !muted;
      if (muted) stopSpeech();
      volume();
      return muted;
    },
    inside(value) {
      if (!value) stopSpeech();
      store.gain.setTargetAtTime(value ? 1 : 0, ctx.currentTime, 0.24);
    },
  };
}
