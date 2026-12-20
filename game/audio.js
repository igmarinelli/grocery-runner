import { skateTrack, tempoControl } from "./skate.js";
import { footfall } from "./footsteps.js";
import { chooseTrack, gameOverClip, lounge, roomMix } from "./lounge.js";
import { pickReply, replies } from "./replies.js";
import { murmur } from "./murmur.js";
import { speechMotion } from "./expression.js";
// A springy upward scoop, four bell strikes and a tiny answering sparkle.
// A single buffer keeps the attack and every beat sample-accurate even
// when the frame that collects the badge takes a long time to render.
function minuteChime(ctx) {
  const hz = 22050;
  const buffer = ctx.createBuffer(1, Math.round(hz * 0.96), hz);
  const out = buffer.getChannelData(0);
  for (const [at, pitch, length, volume, scoop] of [
    [0, 392, 0.139, 0.112, 0.62],
    [0.064, 523.25, 0.227, 0.143, 0.063],
    [0.151, 659.26, 0.241, 0.138, 0.048],
    [0.233, 783.99, 0.248, 0.131, 0.042],
    [0.355, 1046.5, 0.553, 0.146, 0.052],
    [0.359, 523.25, 0.392, 0.052, 0.037],
    [0.501, 1318.51, 0.27, 0.051, 0.019],
    [0.574, 1567.98, 0.362, 0.048, 0.019],
  ]) {
    const start = Math.round(at * hz);
    let phase = 0;
    for (let i = 0; i < length * hz; i++) {
      const t = i / hz;
      const shape = Math.min(1, t / 0.005, (length - t) / 0.041);
      const envelope = shape * Math.exp(-3.15 * t / length);
      phase += (2 * Math.PI * pitch / hz) * (1 - scoop * Math.exp(-t * 93));
      const ring = 0.25 * Math.sin(2.003 * phase) + 0.11 * Math.sin(3 * phase);
      out[start + i] += volume * envelope *
        (Math.sin(phase) + Math.exp(-t * 14) * ring);
    }
  }
  return buffer;
}

// The store soundscape starts after the first gesture. All sounds are generated locally or bundled.
export function makeAudio(ctx) {
  const master = ctx.createGain();
  master.connect(ctx.destination);
  let muted = false,
    focused = document.hasFocus(),
    inside = false;
  const audible = () => !muted && focused && !document.hidden;
  let clip, voice, utterance, lastReply, replyTimer, replyCaption;
  function showReply(text) {
    if (!replyCaption) {
      replyCaption = document.createElement("div");
      replyCaption.id = "playerReply";
      replyCaption.setAttribute("role", "status");
      const who = document.createElement("strong");
      who.textContent = "You";
      replyCaption.append(who,document.createElement("span"));
      document.body.append(replyCaption);
    }
    replyCaption.lastElementChild.textContent = text;
    replyCaption.hidden = false;
  }
  // Voice clips and system speech are outside Web Audio. Lower only the
  // room underneath dialogue, leaving action and phone sounds untouched.
  const store = ctx.createGain();
  store.connect(master);
  const duck = (on) =>
    store.gain.setTargetAtTime(
      on ? 0.31 : 1,
      ctx.currentTime,
      on ? 0.034 : 0.34,
    );
  function stopSpeech() {
    clearTimeout(replyTimer);
    replyTimer = null;
    if (replyCaption) replyCaption.hidden = true;
    if (!voice) return;
    voice.stop();
    voice = null;
    duck(false);
    if (clip) {
      clip.pause();
      clip = null;
    }
    if (utterance) {
      utterance = null;
      window.speechSynthesis?.cancel();
    }
  }
  // The actual media end, never a duration estimate, unlocks a reply.
  // Reserve the short conversational pause so a nearby shopper waits.
  function speak(i, text, speaker, answer) {
    if (!audible() || voice || replyTimer) return;
    const player = replies.has(i);
    const offscreen = player || i === 8 || (i >= 36 && i <= 40);
    const actor = i === 9 || (i >= 41 && i <= 45) ? 6 : i === 10 || i === 11 ? 7 : i;
    const cue = voice = offscreen ? {start(){},end(){},stop(){}} : speechMotion(actor,text);
    let started = false;
    const start = () => {
      if (voice !== cue || !audible()) return;
      started = true;
      if (player) {
        lastReply = i;
        showReply(text);
      }
      cue.start();
      duck(true);
    };
    const end = (success = true) => {
      if (voice !== cue) return;
      if (player && replyCaption) replyCaption.hidden = true;
      cue.end();
      clip = voice = utterance = null;
      duck(false);
      if (success && started && answer && inside && audible()) {
        replyTimer = setTimeout(() => {
          replyTimer = null;
          if (inside && audible()) speak(answer, replies.get(answer), 0);
        }, 190);
      }
    };
    function fallback() {
      if (voice !== cue || !audible() || utterance) return;
      clip = null;
      if (!window.speechSynthesis) {
        end(false);
        return;
      }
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
      utterance = u;
      u.onstart = start;
      u.onend = () => end();
      u.onerror = () => end(false);
      speechSynthesis.speak(u);
    }
    if (__MARKET__ && __SPEECH__[i]) {
      clip = new Audio(__SPEECH__[i]);
      clip.setAttribute("aria-label", text);
      clip.onplaying = start;
      clip.onended = () => end();
      clip.onerror = fallback;
      clip.volume = 0.74;
      clip.play().catch(fallback);
    } else fallback();
  }
  const effects = new Set();
  function volume() {
    const on = audible();
    master.gain.setTargetAtTime(
      on ? 1 : 0,
      ctx.currentTime,
      on ? 0.045 : 0.006,
    );
    if (!on) {
      stopSpeech();
      for (const src of effects) src.stop(ctx.currentTime + 0.025);
      effects.clear();
    }
    updateRoom();
  }
  document.addEventListener("visibilitychange", () => {
    focused = document.hasFocus();
    volume();
  });
  window.addEventListener("blur", () => {
    focused = false;
    volume();
  });
  window.addEventListener("focus", () => {
    focused = true;
    volume();
  });
  window.addEventListener("pagehide", () => {
    focused = false;
    volume();
  });
  window.addEventListener("pageshow", () => {
    focused = document.hasFocus();
    volume();
  });
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function play(source, when, peak, attack, length, output = master) {
    if (!audible()) return;
    effects.add(source);
    source.onended = () => effects.delete(source);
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
  function rustle(freq, level, length, delay = 0, output = master) {
    const band = ctx.createBiquadFilter(),
      source = ctx.createBufferSource();
    band.type = "bandpass";
    band.frequency.value = freq;
    band.Q.value = 0.75;
    band.connect(output);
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
  const shoes = [];
  let previousStep = -Infinity, foot = 0;
  function step(rush) {
    if (!audible() || !inside || ctx.currentTime - previousStep < .115) return;
    previousStep = ctx.currentTime;
    foot = (foot + 1) % 4;
    oneShot(shoes[foot] ??= footfall(ctx,foot), .75 + .25 * Math.min(1,Math.max(0,rush)));
  }
  function exhale() {
    if(!audible()||!inside||voice||replyTimer)return;
    const low=105+Math.random()*19;
    const length=.32+Math.random()*.18;
    rustle(1020,.109,length+.12,.03);
    rustle(630,.088,length,.11);
    if(Math.random()<.58){
      for(const [multiple,gain] of [[1,.034],[2,.018],[4,.01],[5,.008]]){
        tone(low*multiple,low*.68*multiple,length,gain,.03);
      }
    }
  }
  function ticking(level, beat) {
    if (!audible()) return;
    const gain = level === 1 ? 0.018 : 0.032;
    tone(beat % 2 ? 1240 : 950, 535, 0.055, gain);
    rustle(1950, gain * 0.65, 0.042);
    if (level === 2) tone(107, 62, 0.14, 0.036);
  }
  // Decode the optional private notification once, off the speech channel.
  // The list can arrive before decoding completes on an offline launch.
  const notification = typeof __MESSAGE__ !== "undefined" && __MESSAGE__
    ? ctx.decodeAudioData(Uint8Array.from(atob(__MESSAGE__), ch => ch.charCodeAt(0)).buffer)
        .catch(() => null)
    : null;
  let sting, bonus;
  function oneShot(buffer, level = 1) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (level === 1) source.connect(master);
    else {
      const gain = ctx.createGain();
      gain.gain.value = level;
      source.connect(gain);
      gain.connect(master);
    }
    effects.add(source);
    source.onended = () => effects.delete(source);
    source.start();
  }
  function gameOver() {
    if (audible()) oneShot(sting ??= gameOverClip(ctx));
  }
  function minutePickup() {
    if (inside && audible()) oneShot(bonus ??= minuteChime(ctx));
  }
  async function ping() {
    if (!audible()) return;
    if (notification) {
      const sound = await notification;
      if (!audible()) return;
      if (sound) return oneShot(sound, .24);
    }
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
      play(osc, start, level * .4, 0.007, len);
    }
  }
  let beds, room, track, offset = 0, urgent = false;
  function crossfade(r){
    if (r?.tempo) {
      r.tempo.set(urgent, ctx.currentTime);
      r.normal.gain.setTargetAtTime(urgent ? roomMix.suspense : roomMix.music, ctx.currentTime, roomMix.transition);
      return;
    }
    r?.normal?.gain.setTargetAtTime(urgent ? 0 : roomMix.music, ctx.currentTime, roomMix.transition);
    r?.suspense?.gain.setTargetAtTime(urgent ? roomMix.suspense : 0, ctx.currentTime, roomMix.transition);
  }
  function tense(value){
    if(urgent===value)return;
    urgent=value;
    crossfade(room);
  }
  // Render small groups of bars between frames without monopolizing the
  // main thread. A stopped room can never start a late-arriving track.
  const pause = globalThis.scheduler?.yield
    ? () => globalThis.scheduler.yield()
    : globalThis.requestAnimationFrame
      ? () => new Promise(requestAnimationFrame)
      : undefined;
  const lastSong = "grocery-runner:music";
  let song;
  try { song = JSON.parse(localStorage.getItem(lastSong)); } catch {}
  async function music(r) {
    const url = typeof __SKATE__ !== "undefined" && __SKATE__[song];
    const fallback = () => lounge(ctx, pause, song);
    track ??= url ? skateTrack(ctx, url).catch(fallback) : fallback();
    const score = await track;
    if (room !== r || !audible() || !inside) return;
    r.musicStarted = ctx.currentTime;
    r.period = score.music.duration;
    function bed(buffer) {
      const source=ctx.createBufferSource(), gain=ctx.createGain();
      source.buffer=buffer;
      source.loop=true;
      source.connect(gain);
      gain.connect(r.bus);
      gain.gain.value=0;
      if (score.recorded) r.tempo = tempoControl(source, r.musicStarted, offset, urgent);
      source.start(r.musicStarted,offset);
      r.sources.push(source);
      return gain;
    }
    r.normal=bed(score.music);
    if (score.suspense) r.suspense=bed(score.suspense);
    crossfade(r);
  }
  function updateRoom() {
    if (!inside || !audible()) {
      if (!room) return;
      clearTimeout(room.timer);
      if (room.period) {
        const played = room.tempo?.elapsed(ctx.currentTime) ??
          (offset + ctx.currentTime - room.musicStarted);
        offset = played % room.period;
      }
      room.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.028);
      for (const source of room.sources) source.stop(ctx.currentTime + 0.145);
      room = null;
      return;
    }
    if (room) return;
    const r = (room = { bus: ctx.createGain(), sources: [], timer: null });
    r.bus.connect(store);
    r.bus.gain.value = 0;
    // Keep the first frame responsive and allow an immediate exit to cancel.
    r.timer = setTimeout(() => {
      if (room !== r) return;
      beds ??= [murmur(ctx, 13), murmur(ctx, 17)];
      function layer(buffer, frequency, level, pan) {
        const src = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter(),
          stereo = ctx.createStereoPanner(),
          gain = ctx.createGain();
        src.buffer = buffer;
        src.loop = true;
        filter.type = "lowpass";
        filter.frequency.value = frequency;
        gain.gain.value = level;
        stereo.pan.value = pan;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(stereo);
        stereo.connect(r.bus);
        src.start(ctx.currentTime, Math.random() * buffer.duration);
        r.sources.push(src);
        return { stereo, gain };
      }
      music(r);
      layer(noise, 530, roomMix.air, 0);
      const voices = [
        layer(beds[0], 1420, roomMix.voices[0], -0.49),
        layer(beds[1], 1320, roomMix.voices[1], 0.48),
      ];
      r.bus.gain.setTargetAtTime(1, ctx.currentTime, 0.34);
      // Drifting, independent conversations. Every few seconds one till
      // rustles bags, sometimes scanning a short run of items in the distance.
      function activity() {
        if (room !== r || !audible()) return;
        const now = ctx.currentTime;
        voices.forEach(({ stereo, gain }, i) => {
          const side = i ? 1 : -1;
          stereo.pan.setTargetAtTime(
            side * (0.13 + Math.random() * 0.6),
            now,
            1.9,
          );
          gain.gain.setTargetAtTime(roomMix.voices[i] * (.83 + Math.random() * .32), now, 1.5);
        });
        const checkout = ctx.createStereoPanner();
        checkout.pan.value = (Math.random() - 0.5) * 1.48;
        checkout.connect(r.bus);
        const count = Math.random() < .72 ? 1 : 0;
        const pitch = 1130 + Math.random() * 480;
        for (let j = 0; j < count; j++) {
          const osc = ctx.createOscillator();
          osc.frequency.value = pitch;
          play(
            osc,
            now + 0.12 + j * (0.41 + Math.random() * 0.64),
            roomMix.scanner * (.82 + Math.random() * .18),
            0.009,
            0.128,
            checkout,
          );
        }
        for (let j = 0; j < 3; j++)
          rustle(
            670 + Math.random() * 1320,
            roomMix.bag,
            0.19 + Math.random() * 0.19,
            0.16 + j * 0.114,
            checkout,
          );
        r.timer = setTimeout(activity, 9200 + Math.random() * 8400);
      }
      r.timer = setTimeout(activity, 5600 + Math.random() * 5100);
    }, 90);
  }
  volume();
  return {
    speak,
    tense,
    stopSpeech,
    get speaking() {return !!(voice || replyTimer);},
    get speechTime() {return clip?.currentTime;},
    shopper(id,text,speaker) {
      if (inside) speak(id,text,speaker,pickReply(id,lastReply));
    },
    cashier(text,id) {
      if (inside) speak(id,text,1,pickReply(id,lastReply));
    },
    tone,
    touch,
    drop,
    step,
    ping,
    gameOver,
    minutePickup,
    ticking,
    exhale,
    toggle() {
      muted = !muted;
      volume();
      return muted;
    },
    inside(value) {
      if (!value) {stopSpeech();tense(false);}
      if (value && !inside) {
        song = chooseTrack(song);
        try { localStorage.setItem(lastSong, JSON.stringify(song)); } catch {}
        track = null;
        offset = 0;
        previousStep = -Infinity;
      }
      inside = value;
      updateRoom();
    },
  };
}
