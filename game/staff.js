import { butcherMotion } from "./butcher-motion.js";
import { checkoutShift } from "./checkout.js";
import { expressions } from "./expression.js";
import { neck } from "./neck.js";
import { tailor } from "./materials.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import model from "./assets/Staff.glb";

// Batch fabric, hair and skin separately within each moving joint.
function combine(root) {
  root.updateMatrixWorld(true);
  for (const g of [
    ...root.children,
    ...root.children.flatMap((o) => o.children),
  ]) {
    if (!g.isObject3D || g.isMesh) continue;
    const batches = new Map();
    for (const mesh of [...g.children]) {
      if (!mesh.isMesh || mesh.material.map || mesh.name.endsWith("Elbow")) continue;
      const m = mesh.material;
      if (!batches.has(m)) batches.set(m, []);
      batches.get(m).push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
      mesh.removeFromParent();
    }
    for (const [m, parts] of batches) {
      const shape = mergeGeometries(parts);
      g.add(new T.Mesh(shape, m));
      parts.forEach((p) => p.dispose());
    }
  }
}

export async function makeStaff(
  world,
  { panel, box, cyl, metal, wood, warm, paint, rng, group, mesh, oval, lanes, setSigns },
) {
  const { scene } = await new GLTFLoader().parseAsync(model.buffer, "");
  combine(scene);
  const clerk = (name, x, z, side) => {
    const actor = scene.getObjectByName(name);
    const head=neck(actor.getObjectByName(name+"Bust"), actor.getObjectByName(name+"Look"),
       new T.Vector3(0,side ? 1.53 : 1.567,0),side ? 1.411 : 1.421,side ? 1.48 : 1.513);
    for (const joint of ["Reach","Rest"]) {
      const group = actor.getObjectByName(name+joint);
      neck(actor.getObjectByName(name+joint+"Elbow"),group,group.position.clone());
    }
    for (const sign of [-1,1]) {
      const foot = group(sign*.119,0,0,actor);
      foot.rotation.y=sign*.12;
      cyl(0,.162,0,.068,.168,0x243139,foot,.09);
      oval(0,.092,.008,.072,.089,.092,0x202628,foot);
      oval(0,.063,.071,.076,.056,.139,0x22292c,foot);
      box(0,.024,.059,.151,.044,.287,0x12181b,foot,.021);
    }
    actor.position.set(x, 0, z);
    actor.rotation.y = side ? Math.PI : 0;
    const arm = actor.getObjectByName(name + "Reach").parent;
    panel(
      0,
      side ? 1.095 : 1.169,
      0.182,
      0.157,
      0.074,
      "#164531",
      [
        ["HOLY FOODS", 0.32, 0.26, "bold"],
        [name, 0.72, 0.36, "bold", "#ffe0a2"],
      ],
      actor,
    );
    return { actor, head, arm, side,pose:expressions(head,name) };
  };
  const leon = clerk("Leon", 6.3, -0.805, false),
    joy = clerk("Joy", lanes[2].x + 0.23, lanes[2].z + 0.74, true);
  const shift = checkoutShift(lanes, joy.actor.position, setSigns);
  world.add(scene);
  const scanner = group(0.126, 0.079, 0.369, joy.arm);
  scanner.rotation.x = 0.38;
  box(0, 0.01, 0, 0.048, 0.137, 0.049, 0x263336, scanner, 0.01);
  box(0, 0.077, 0.03, 0.095, 0.075, 0.15, 0x233336, scanner, 0.019);
  const beam = new T.MeshBasicMaterial({ color: 0xff2545 });
  box(0, 0.074, 0.106, 0.066, 0.015, 0.003, beam, scanner);
  const butcher = butcherMotion(leon.actor);
  const wrapped = group(0, 0.074, 0.071, butcher.support);
  wrapped.rotation.y = 0.18;
  const kraft = new T.MeshStandardMaterial({
    roughness: 0.82,
    map: paint(256, 256, (c) => {
      c.fillStyle = "#ca986c";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 7600; i++) {
        c.fillStyle = i % 2 ? "#59371424" : "#fbe1b528";
        c.fillRect(rng() * 256, rng() * 256, 2, 1);
      }
    }),
  });
  box(0, 0, 0, 0.255, 0.093, 0.194, kraft, wrapped, 0.018);
  for (const dir of [-1, 1]) {
    box(0, dir * 0.047, 0, 0.006, 0.003, 0.172, 0xf5ecd1, wrapped);
    box(0, dir * 0.047, 0, 0.229, 0.003, 0.006, 0xf5ecd1, wrapped);
    box(0, 0, dir * 0.097, 0.006, 0.068, 0.003, 0xf5ecd1, wrapped);
    box(dir * 0.127, 0, 0, 0.003, 0.068, 0.006, 0xf5ecd1, wrapped);
  }
  cyl(0, 0.05, 0, 0.032, 0.004, 0x1b4e37, wrapped);
  const parcels = new Map();
  function wrap(item) {
    let parcel = parcels.get(item);
    if (!parcel) {
      parcel = wrapped.clone();
      parcel.position.set(0, 0, 0);
      parcel.rotation.set(0, 0, 0);
      panel(
        0,
        0.054,
        0,
        0.135,
        0.066,
        "#164531",
        [[item.name, 0.51, 0.28, "bold"]],
        parcel,
      ).rotation.x = -Math.PI / 2;
      parcels.set(item, parcel);
    }
    // Launch the selected unit from his palm instead of the display tray.
    if (wrapped.visible) {
      wrapped.getWorldPosition(item.model.position);
      wrapped.getWorldQuaternion(item.model.quaternion);
      butcher.pass(performance.now());
    }
    item.model.children[0].visible = false;
    item.model.add(parcel);
    parcel.visible = true;
    item.package = parcel;
  }
  // Hand-thrown brick, spice jars, knife rail and warm pools of task light.
  const brick = paint(1024, 512, (c, w, h) => {
    c.fillStyle = "#b5947f";
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 8; i++) {
        c.fillStyle = ["#984832", "#a35940", "#934a35", "#aa5c3a", "#84432e"][
          Math.floor(rng() * 5)
        ];
        c.beginPath();
        c.roundRect(
          i * 128 + (j % 2) * 64 + 2,
          (j * h) / 12 + 2,
          124,
          h / 12 - 4,
          5,
        );
        c.fill();
      }
    for (let i = 0; i < 40000; i++) {
      c.fillStyle = i % 2 ? "#3b17121a" : "#ffe6c31c";
      c.fillRect(rng() * w, rng() * h, 1 + 3 * rng(), 1 + rng() * 2);
    }
  });
  brick.wrapS = brick.wrapT = T.RepeatWrapping;
  brick.repeat.set(2.4, 2);
  const wall = group(6.32, 0, -1.839);
  box(
    0,
    1.76,
    0,
    5.04,
    3.55,
    0.14,
    new T.MeshStandardMaterial({ map: brick }),
    wall,
  );
  box(0, 2.29, 0.12, 1.53, 0.842, 0.07, wood, wall);
  panel(
    0,
    2.29,
    0.16,
    1.47,
    0.782,
    "#262a28",
    [
      ["BUTCHER", 0.25, 0.182, "bold"],
      ["✧    Prime cuts    ✧", 0.526, 0.17, "italic bold", "#ffdaa0"],
      ["HAND CUT DAILY", 0.754, 0.072],
    ],
    wall,
  );
  for (let row = 0; row < 3; row++) {
    box(-1.55, 1.24 + 0.348 * row, 0.217, 1.26, 0.043, 0.31, wood, wall);
    for (let j = 0; j < 6; j++) {
      cyl(
        -2.04 + j * 0.196,
        1.37 + 0.348 * row,
        0.21,
        0.076,
        0.209,
        [0x84482d, 0x623020, 0xa07330, 0x4e5828][(row + j) % 4],
        wall,
      );
      cyl(
        -2.04 + j * 0.196,
        1.47 + 0.348 * row,
        0.21,
        0.078,
        0.033,
        metal,
        wall,
      );
      cyl(
        -2.04 + j * 0.196,
        1.37 + 0.348 * row,
        0.21,
        0.077,
        0.084,
        0xecc988,
        wall,
      );
    }
  }
  box(1.43, 1.76, 0.14, 1.12, 0.069, 0.055, 0x35271f, wall);
  for (let i = 0; i < 5; i++) {
    box(
      1.029 + i * 0.2,
      1.897,
      0.187,
      0.055,
      0.22,
      0.038,
      0x302725,
      wall,
      0.012,
    );
    box(
      1.051 + i * 0.2,
      1.644,
      0.18,
      0.103,
      0.31 - i * 0.022,
      0.026,
      0xc6c6c5,
      wall,
      0.01,
    );
  }
  for (const i of [-1, 1]) {
    const x = 6.3 + i * 0.926;
    cyl(x, 3.28, -0.48, 0.015, 2.38, 0x211c14);
    cyl(x, 2.14, -0.48, 0.065, 0.247, metal, undefined, 0.226);
    cyl(x, 2.04, -0.48, 0.214, 0.015, warm);
  }
  for (const obj of [joy, leon]) {
    obj.head.traverse((o) => {
      if (o.isMesh && o.material.map) o.material.roughness = 0.85;
    });
  }
  const key = new T.PointLight(0xffeddb, 1.38, 3.25);
  const rim = new T.PointLight(0xffc991, 2.8, 2.8);
  world.add(key, rim);
  const cam = new T.PerspectiveCamera(43, 1, 0.022, 10);
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  let since = 0;
  function frame(view, mode, time) {
    const focus = mode === "meat" ? leon : mode === "pay" ? joy : null;
    if (!focus) since = 0;
    if (focus && !since) since = time;
    const t = quiet.matches ? 1 : (time - since) * 0.001;
    const approach = quiet.matches ? 1 : 1 - Math.exp(-8 * t);
    const near = focus || (view.position.z > 16 ? joy : leon);
    const p = near.actor.position,
      flip = near.side ? -1 : 1;
    key.position.set(p.x - 0.51 * flip, 2.15, p.z + 0.98 * flip);
    rim.position.set(p.x + 0.62 * flip, 2.19, p.z - 0.41 * flip);
    if (focus) {
      cam.aspect = view.aspect;
      cam.fov = cam.aspect < 1 ? 57 : 43;
      cam.updateProjectionMatrix();
      const d = (focus.side ? 1.52 : 1.68) + 0.17 * (1 - approach);
      const offset = cam.aspect < 1 ? 0 : 0.19 * d * cam.aspect;
      cam.position.set(p.x + 0.02 * flip, 1.606, p.z + flip * d);
      cam.lookAt(p.x + offset * flip, cam.aspect < 1 ? 1.22 : 1.483, p.z);
    }
    for (const c of [joy, leon]) {
      const { head, arm, actor, side } = c;
      const q = actor.position;
      const looking = focus === c;
      const wave = quiet.matches ? 0 : Math.sin(time * 0.0029);
      const yaw = Math.atan2(
        (view.position.x - q.x) * (side ? -1 : 1),
        Math.abs(view.position.z - q.z),
      );
      head.rotation.y = looking ? 0 : T.MathUtils.clamp(yaw, -0.52, 0.52);
      head.rotation.z = looking ? 0.082 * wave : wave * 0.021;
      head.rotation.x = looking
        ? -0.005 + 0.105 * Math.sin(Math.min(1, t * 1.52) * Math.PI)
        : 0.068 + 0.038 * wave;
      const laugh=c.pose(time);
      head.rotation.x-=.081*laugh;
      actor.position.y = 0.003 * wave+.009*laugh;
      if (c === leon) {
        butcher.frame(time, looking, quiet.matches);
        continue;
      }
      arm.rotation.x = looking ? -0.39 * approach + 0.077 * wave : 0.032 * wave;
      arm.rotation.y = looking ? 0.13 * Math.sin(3 * t) : 0;
    }
    beam.color.set(focus === joy && Math.sin(t * 7) > 0 ? 0xff0923 : 0x850916);
    wrapped.visible = focus === leon;
    return focus ? cam : view;
  }
  return {
    get openLane() { return shift.openLane; },
    startShift() { shift.start(); butcher.reset(); },
    greetButcher: butcher.greet,
    positions:[leon.actor.position,joy.actor.position],frame, wrap, dress: (maps) => tailor(scene, maps)
  };
}
