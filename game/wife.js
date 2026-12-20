import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import wifeAsset from "./assets/Wife.glb";
import { neck } from "./neck.js";
import { expressions } from "./expression.js";

const smooth = T.MathUtils.smoothstep;

// Additional facial shapes stay in bind space under the same animated
// head as the glasses and earrings. The jaw and eyelids use speechMotion.
function reactionShapes(head) {
  const mesh = head.userData.surface;
  const g = mesh.geometry,
    pos = g.attributes.position;
  const frown = [],
    brows = [],
    wide = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const front = smooth(z, 0.047, 0.078);
    const lip =
      front *
      (1 - smooth(Math.abs(x), 0.052, 0.078)) *
      (1 - smooth(Math.abs(y - 0.58), 0.02, 0.049));
    const u = Math.abs(x) / 0.054;
    frown.push(
      -x * 0.12 * lip,
      lip * (-0.019 * Math.min(1, u * u) - 0.56 * (y - 0.58)),
      0,
    );
    const eyebrow =
      front *
      (1 - smooth(Math.abs(y - 0.713), 0.009, 0.024)) *
      (1 - smooth(Math.abs(x), 0.077, 0.098));
    brows.push(0, 0.012 * eyebrow * (x < 0 ? 1 : 0.56), 0.001 * eyebrow);
    const lid =
      front *
      (1 - smooth(Math.abs(y - 0.668), 0.015, 0.031)) *
      (1 - smooth(Math.abs(Math.abs(x) - 0.047), 0.023, 0.039));
    wide.push(0, lid * (y - 0.668) * 0.19, 0);
  }
  g.morphAttributes.position.push(
    ...[frown, brows, wide].map((a) => new T.Float32BufferAttribute(a, 3)),
  );
  mesh.updateMorphTargets();
  return mesh.morphTargetInfluences;
}

export async function makeWife(set) {
  const { scene } = await new GLTFLoader().parseAsync(wifeAsset.buffer, "");
  set.add(scene);
  scene.visible = false;
  const get = (name) => scene.getObjectByName(name);
  const pivot = get("WifeLook");
  const head = neck(
    get("WifeBust"),
    pivot,
    pivot.position.clone(),
    0.457,
    0.519,
  );
  const pose = expressions(head, "Wife"),
    morph = reactionShapes(head);
  const left = get("LeftForearm"),
    right = get("RightForearm");
  const rim = new T.PointLight(0xffcca2, 0.72, 1.05);
  rim.position.set(0.35, 0.91, -1.23);
  set.add(rim);
  rim.visible = false;
  function show(visible) {
    scene.visible = visible;
    rim.visible = visible;
  }
  function frame(now, t, reaction, quiet) {
    const { emotion, duration } = reaction;
    const happy = emotion === "happy",
      surprised = emotion === "surprised";
    const sad = emotion === "disappointed",
      tease = emotion === "teasing";
    const glance = quiet ? 0 : 1 - smooth(t, -0.31, 0.18);
    const speaking =
      smooth(t, 0, 0.14) * (1 - smooth(t, duration - 0.42, duration - 0.14));
    const accent = quiet ? 0 : speaking;
    const pulse = Math.sin(t * 5.6) * accent;
    const breath = quiet ? 0 : Math.sin(t * 2.7);
    const tilt = tease ? 0.13 : sad ? -0.085 : happy ? 0.061 : -0.031;
    scene.position.set(0.009 * breath, 0.037 + 0.004 * breath, -0.948);
    scene.rotation.x = (sad ? 0.031 : surprised ? -0.033 : 0) + glance * 0.035;
    head.rotation.x =
      0.205 * glance +
      (happy ? 0.059 : surprised ? -0.051 : 0.017) * pulse -
      0.023;
    head.rotation.y =
      (sad ? 0.145 * Math.sin(6.7 * t) : tease ? 0.114 : happy ? -0.04 : 0.01) *
      accent;
    head.rotation.z = tilt * (1 - glance) + 0.021 * pulse;
    // Bent elbows stay planted as the hands gesture above the counter.
    left.rotation.x =
      -0.14 - glance * 0.08 - accent * (surprised ? 0.9 : tease ? 0.52 : 0.16);
    right.rotation.x =
      -0.12 -
      accent * (happy ? 0.59 : sad ? 0.29 : surprised ? 0.94 : 0.14) -
      0.09 * pulse;
    right.rotation.y = (sad ? -0.22 : 0.17) * accent;
    left.rotation.y = -0.12 * accent;
    pose(
      now,
      happy ? 0.67 : tease ? 0.28 : 0,
      speaking * (0.48 + 0.31 * Math.sin(t * 26)),
    );
    morph[3] = sad ? 0.93 : tease ? 0.38 : surprised ? 0.61 : 0.04;
    morph[4] = surprised
      ? 0.96
      : tease
        ? 0.86
        : sad
          ? 0.43
          : 0.22 + 0.1 * pulse;
    morph[5] = surprised ? 0.99 : tease ? 0.21 : sad ? -0.34 : 0.12;
  }
  return { show, frame };
}
