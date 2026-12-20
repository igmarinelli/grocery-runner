import { expressions } from "./expression.js";
import { neck } from "./neck.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import runnerAsset from "./assets/Runner.glb";
export async function makeOpening(renderer, ui, dress) {
  const stream = new Blob([runnerAsset])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const { scene } = await new GLTFLoader().parseAsync(
    await new Response(stream).arrayBuffer(),
    "",
  );
  dress?.(scene);
  const cam = new T.PerspectiveCamera(29, 1, 0.05, 12);
  const key = new T.DirectionalLight(0xfff8f2, 1.48);
  key.position.set(3.2, 3, 3);
  const rim = new T.DirectionalLight(0xffdbac, 3.6);
  rim.position.set(-3, 2, -3);
  const ambient = new T.HemisphereLight(0xfffaff, 0xe6ecff, 1.85);
  const glow = new T.PointLight(0xa6edff, 0, 1.1);
  glow.position.set(0.13, 1.45, 0.38);
  scene.add(key, rim, ambient, glow);
  const get = (name) => scene.getObjectByName(name);
  const root = get("Runner"),
    body = get("Breath"),
    head = neck(get("Bomber"),get("Glance"),get("Glance").position.clone(),1.383-1.016,1.448-1.016),
    arm = get("Read"),
    grip = get("Grip"),
    basket = get("Swing");
  const pose=expressions(head,"Runner");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const { backdrop } = ui;
  const floor = backdrop.getContext("2d");
  function mount() {
    const { width: w, height: h } = renderer.domElement;
    backdrop.width = w;
    backdrop.height = h;
    floor.drawImage(renderer.domElement, 0, 0);
    cam.aspect = w / h;
    const wide = w / h >= 1.13;
    cam.position.set(0, wide ? 1.108 : 1.04, wide ? 3.04 : 4.29);
    cam.setViewOffset(
      w,
      h,
      -w * (wide ? 0.205 : 0.186),
      wide ? 0 : -h * 0.075,
      w,
      h,
    );
    if (w / h < 0.87) {
      cam.position.set(0, 1.04, Math.max(4.9, (1.94 * h) / w));
      cam.setViewOffset(w, h, -w * 0.086, -h * 0.031, w, h);
    }
    cam.updateProjectionMatrix();
  }
  let arrival = 0, poseIndex=0;
  function animate(now) {
    const t = now * 0.001,
      elapsed = arrival ? (now - arrival) * 0.001 : 0;
    const q = quiet.matches ? 0 : 1;
    const read = arrival
      ? quiet.matches
        ? 1
        : T.MathUtils.smootherstep(elapsed, 0.06, 0.77)
      : 0;
    const ping = arrival ? Math.sin(Math.min(1, elapsed / 0.51) * Math.PI) : 0;
    // A quick double take, a tilted read, or the original glance.
    const nod = poseIndex===1 && elapsed<1.6 ? Math.sin(Math.max(0,elapsed-.48)*11)*Math.sin(Math.max(0,elapsed-.48)*2.8)*q : 0;
    const tilt = poseIndex===2 ? read*q : 0;
    root.rotation.y = -0.12 + tilt*.08;
    body.rotation.z = 0.017 * q * Math.sin(t * 1.52);
    body.rotation.x = 0.021 + q * 0.009 * Math.cos(t * 2.7);
    head.rotation.y = 0.095 + read * 0.33 + 0.045 * q * Math.sin(t * 0.88);
    head.rotation.x =
      -0.044 +
      0.525 * read +
      q * (0.022 * Math.sin(t * 1.76) + 0.021 * Math.sin(t * 0.8));
    head.rotation.z = 0.023 + 0.067 * read + 0.016 * q * Math.sin(t * 1.86);
    arm.rotation.x = 0.33 - 0.52 * read + 0.019 * q * Math.sin(t * 1.4);
    arm.rotation.y = 0.013 * read;
    arm.rotation.z = ping * q * 0.09;
    grip.rotation.x = q * 0.028 * Math.sin(t * 1.82);
    basket.rotation.z = q * 0.041 * Math.sin(t * 1.82 + 0.6);
    basket.rotation.y = 0.26 + q * 0.037 * Math.cos(t * 1.42);
    head.rotation.x+=nod*.108;
    head.rotation.z-=tilt*.19;
    arm.rotation.z+=tilt*.054;
    body.rotation.z+=nod*.018;
    basket.rotation.z+=nod*.046;
    pose(now,read*.67);
    glow.intensity = 0.024 * read + 0.028 * ping;
    renderer.clear();
    renderer.render(scene, cam);
  }
  return {
    mount,
    animate,
    receive(index=0) {
      poseIndex=index;
      arrival = performance.now();
    },
  };
}
