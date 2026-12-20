import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import wifeAsset from "./assets/Wife.glb";

const smooth = T.MathUtils.smoothstep;
const pulse = (t, a, b, c) => smooth(t, a, b) * (1 - smooth(t, b, c));

// Unrecorded lines get approximate timing from the words, including pauses.
// The recorded lines can pass their own timestamped mouth shapes instead.
function fallback(text, duration) {
  const sounds = text.toLowerCase().match(/th|oo|ow|ee|[a-z]|[ ,.!?]/g) || [];
  const timeline = [];
  let elapsed = 0;
  for (const token of sounds) {
    const v = token === "th" ? "TH" :
      /[mbp]/.test(token) ? "MBP" : /[fv]/.test(token) ? "FV" :
      /oo|[wu]/.test(token) ? "OO" : /o/.test(token) ? "OH" :
      /[atkh]/.test(token) ? "AA" : /[eisy]/.test(token) ? "EE" :
      /[ldrn]/.test(token) ? "L" : "rest";
    if (v !== timeline.at(-1)?.v) timeline.push({ t: elapsed, v });
    elapsed += /[,.?!]/.test(token) ? 2.4 : /[aeoui]/.test(token) ? 1.5 : 0.79;
  }
  for (const cue of timeline) cue.t *= duration / Math.max(1, elapsed);
  return timeline;
}

export async function makeWife(set) {
  const stream = new Blob([wifeAsset]).stream().pipeThrough(new DecompressionStream("gzip"));
  const { scene } = await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(), "");
  const find = name => scene.getObjectByName(name);
  const head = find("WifeLook");
  const arms = [find("LeftForearm"), find("RightForearm")];
  const wrists = [find("LeftHand"), find("RightHand")];
  const shapes = [];
  scene.traverse(o => {
    if (o.morphTargetDictionary) {
      for (const [name, i] of Object.entries(o.morphTargetDictionary))
        shapes.push([o.morphTargetInfluences, i, name]);
    }
    if (o.material?.name === "Catchlight") o.material.emissive.setHex(0xfaf1d9);
  });
  const rim = new T.PointLight(0xffdaae, .46, 1.08);
  rim.position.set(.38, .95, -1.32);
  set.add(scene, rim);
  function show(visible) {
    scene.visible = rim.visible = visible;
  }
  show(false);
  let current, track;
  function frame(now, t, reaction, quiet) {
    const { emotion, duration, text, visemes } = reaction;
    if (current !== reaction) {
      current = reaction;
      track = visemes?.length ? visemes : fallback(text ?? "", duration);
    }
    const happy = emotion === "happy", tease = emotion === "teasing";
    const sad = emotion === "disappointed", surprised = emotion === "surprised";
    const glance = quiet ? 0 : 1 - smooth(t, -.27, .16);
    const emphasis = pulse(t, -.1, .37, 1.09);
    const finish = pulse(t, duration - .86, duration - .37, duration + .26);
    const accent = quiet ? 0 : emphasis + .71 * finish;
    const speech = smooth(t, -.045, .087) * (1 - smooth(t, duration - .19, duration));
    const blinkAt = .58 + (reaction.voice % 6 || 0) * .17;
    const blink = Math.max(pulse(t, -.23, -.15, -.035),
      pulse(t, blinkAt, blinkAt + .063, blinkAt + .18),
      pulse(t, 2.65, 2.71, 2.84));
    const pose = {
      Blink: blink,
      Wide: (1 - blink) * (surprised ? .48 + .46 * emphasis : 0),
      Squint: (1 - blink) * (happy ? .21 + .31 * finish : tease ? .18 : sad ? .22 : 0),
      Worry: sad ? .76 + .16 * emphasis : 0,
      Raise: surprised ? .69 + .26 * emphasis : happy ? .23 * emphasis : .04,
      Arch: tease ? .7 + .28 * emphasis : 0,
      LookDown: glance,
      LookAside: .34 * Math.sin(t * 3.2) + (tease ? .35 : 0)
    };
    let i = 0;
    while (i < track.length && track[i].t <= t) i++;
    const a = track[i - 1], b = track[i];
    const blend = b ? smooth(t, Math.max(a?.t ?? -.2, b.t - .088), b.t) : 0;
    let used = 0;
    for (const [v, w] of [[a?.v, 1 - blend], [b?.v, blend]]) {
      if (!v || v === "rest") continue;
      const weight = w * speech * (v === "MBP" ? 1 : .86);
      pose[v] = (pose[v] || 0) + weight;
      used += weight;
    }
    const free = 1 - used;
    pose.Smile = free * (happy ? .97 : tease ? .53 : .02);
    pose.Frown = sad ? free * .94 : 0;
    if (surprised) pose.OH = (pose.OH || 0) + free * (.23 + .51 * emphasis);
    pose.Jaw = (pose.AA || 0) * .98 + (pose.OH || 0) * .74 + (pose.L || 0) * .39;
    for (const [values, i, name] of shapes) values[i] = pose[name] || 0;

    // Body language leads each phrase. The elbows stay planted, the palms
    // roll independently, and the gaze returns from the groceries first.
    const breath = quiet ? 0 : Math.sin(t * 2.74);
    const tilt = tease ? .108 : sad ? -.081 : happy ? .047 : -.025;
    scene.position.set(.006 * breath, .023 + .002 * breath, -.948);
    scene.rotation.x = (sad ? .037 : surprised ? -.03 : 0) * accent;
    head.rotation.set(.16 * glance + (happy ? .077 : surprised ? -.062 : .027) * accent - .021,
      (sad ? .116 * Math.sin(t * 7) : tease ? .093 : -.037) * accent,
      tilt * (1 - glance) + .015 * breath);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const amount = (surprised ? .92 : sad ? [.19, .56][i] :
        tease ? [.69, .14][i] : [.21, .71][i]) * accent;
      arms[i].rotation.set(-.057 - amount, side * amount * .24, 0);
      wrists[i].rotation.set(.07 - amount * .4, -side * amount * .26, side * amount * 1.46);
    }
  }
  return { show, frame };
}
