import { restockSpot } from "./aisles.js";
import * as T from "three";
import { restockRoute, restockStops } from "./restock-route.js";
import { packSpec } from "./packaging.js";
import { neck } from "./neck.js";
import { garment, shopperProfile } from "./tailoring.js";
import { expressions } from "./expression.js";

// Shape and landmarks come from the adult shopper bust. Re-tone the atlas
// in the material so highlights, freckles and individual hair strands survive.
function portraitMap(paint, portrait) {
  return paint(512, 724, (c, w, h) => {
    c.drawImage(portrait.image, 840, 0, w, h, 0, 0, w, h);
    const frame = c.getImageData(0, 0, w, h),
      data = frame.data;
    const mix = T.MathUtils.lerp,
      smooth = T.MathUtils.smoothstep;
    for (let i = 0; i < data.length; i += 4) {
      const x = Math.abs(((i / 4) % w) - 256),
        y = Math.floor(i / (4 * w));
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const hair =
        (1 - smooth(r - b, 20, 61)) *
        (1 - smooth(y, 162 + 0.004 * x * x, 200 + 0.004 * x * x));
      const light = Math.sqrt((r + g + b) / 765);
      const iris =
        (1 - smooth(Math.hypot(x - 80, y - 326), 19, 25)) * smooth(g, 15, 37);
      const skin = smooth(r - b, 4, 70);
      data[i] = mix(r + skin * 18, 36 + 108 * light, hair) - iris * 28;
      data[i + 1] = mix(g + skin * 31, 17 + 73 * light, hair) + iris * 48;
      data[i + 2] = mix(b + skin * 38, 12 + 59 * light, hair) + iris * 50;
      // The reference ponytail borders the jaw. Extend the cheek tone
      // onto the newly exposed nape, staying clear of lips and eyelids.
      const border = 146 - 53 * smooth(y, 430, 569);
      const nape = smooth(x, border - 11, border + 15) * smooth(y, 340, 448);
      const temple =
        smooth(x, 156, 175) * smooth(y, 224, 277) * (1 - smooth(y, 340, 465));
      const coverage = Math.max(nape, temple);
      const shade = smooth(y, 400, 590);
      data[i] = mix(data[i], 228 - 21 * shade, coverage);
      data[i + 1] = mix(data[i + 1], 162 - 19 * shade, coverage);
      data[i + 2] = mix(data[i + 2], 128 - 17 * shade, coverage);
    }
    c.putImageData(frame, 0, 0);
  });
}

export function restocker({
  world,
  group,
  mesh,
  oval,
  shade,
  paint,
  portrait,
  maps,
  batch,
  stock,
}) {
  const person = group(restockSpot.x, 0, restockSpot.z, world);
  person.name = "Sunny";
  person.rotation.y = -Math.PI / 2;
  const torso = group(0, 0, 0, person);
  const upper = group(0, 0.925, 0, torso);
  const head = group(0, 0.681, 0.005, upper);
  const skin = 0xe7a37e,
    thread = 0xf5ebd7,
    gold = 0xc9974f;
  const material = (color, map) =>
    new T.MeshStandardMaterial({
      color,
      map,
      roughness: 0.82,
      bumpMap: map,
      bumpScale: 0.001,
    });
  const cotton = material(0xffeed9, maps.cotton),
    apron = material(0x144934, maps.cotton);
  const denim = material(0x50758a, maps.jeans),
    trim = material(0x85a4ae, maps.jeans);
  const brunette = material(
    0xf3dbbb,
    paint(256, 128, (c, w, h) => {
      for (let x = 0; x < w; x++) {
        const v =
          0.51 +
          0.19 * Math.sin(x * 1.35) +
          0.12 * Math.cos(x * 7) +
          0.12 * Math.sin(x * 0.31);
        c.fillStyle = "hsl(19 47% " + (15 + 18 * v) + "%)";
        c.fillRect(x, 0, 1, h);
      }
    }),
  );
  const cube = new T.BoxGeometry();
  function box(p, x, y, z, w, h, d, m) {
    const o = mesh(cube, m, x, y, z, p);
    o.scale.set(w, h, d);
    return o;
  }
  function cord(p, points, r, m) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    return mesh(new T.TubeGeometry(curve, 12, r, 6), m, 0, 0, 0, p);
  }
  function label(p, x, y, z, w, h, draw) {
    const map = paint(512, Math.round((512 * h) / w), draw);
    return mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map }),
      x,
      y,
      z,
      p,
    );
  }
  function form(p, m, rows, wrinkle = 0.002) {
    return mesh(garment(rows, wrinkle), m, 0, 0, 0, p);
  }
  // Bun, gathered crown, loose side locks and small gold hoops.
  oval(0, 0.038, -0.064, 0.128, 0.179, 0.129, brunette, head);
  oval(0, 0.146, -0.023, 0.124, 0.076, 0.129, brunette, head);
  oval(0, -0.045, -0.089, 0.116, 0.099, 0.085, brunette, head);
  oval(0, 0.196, -0.097, 0.079, 0.023, 0.069, apron, head).rotation.x = 0.74;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const bun = oval(
      0.051 * Math.cos(a),
      0.219 + 0.018 * Math.sin(a * 2),
      -0.116 + 0.049 * Math.sin(a),
      0.049,
      0.066,
      0.059,
      brunette,
      head,
    );
    bun.rotation.z = a * 0.7;
  }
  for (const s of [-1, 1]) {
    oval(s * 0.113, -0.012, 0.003, 0.021, 0.042, 0.022, skin, head);
    mesh(
      new T.TorusGeometry(0.015, 0.0021, 6, 16),
      gold,
      s * 0.124,
      -0.054,
      0.02,
      head,
    );
    for (let i = 0; i < 5; i++) {
      const t = i * 0.015;
      cord(
        head,
        [
          [s * (0.026 + t), 0.164, 0.096 - t * 0.34],
          [s * (0.073 + t * 0.65), 0.176, 0.031 - t],
          [s * (0.058 + t * 0.46), 0.188, -0.066],
          [0.012 * s, 0.216, -0.116],
        ],
        0.012,
        brunette,
      );
    }
    cord(
      head,
      [
        [s * 0.087, 0.126, 0.071],
        [s * 0.109, 0.062, 0.048],
        [s * 0.117, 0.007, 0.062],
        [s * 0.117, -0.038, 0.052],
      ],
      0.006,
      brunette,
    );
    cord(
      head,
      [
        [s * 0.09, 0.114, 0.069],
        [s * 0.112, 0.063, 0.058],
        [s * 0.11, 0.028, 0.064],
        [s * 0.112, -0.018, 0.068],
      ],
      0.0022,
      brunette,
    );
    cord(
      head,
      [
        [s * 0.031, 0.216, -0.106],
        [s * 0.11, 0.261, -0.103],
        [s * 0.093, 0.218, -0.141],
      ],
      0.0036,
      brunette,
    );
  }
  batch(head);
  const faceTexture = portraitMap(paint, portrait);
  const profile = shopperProfile(1, 1096);
  const uv = profile.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, (uv.getX(i) * 2172 - 840) / 512);
    const p = profile.attributes.position;
    const y = p.getY(i),
      x = p.getX(i),
      z = p.getZ(i);
    const cheek = Math.exp(
      -(((Math.abs(x) - 0.06) / 0.04) ** 2 + ((y - 0.612) / 0.04) ** 2),
    );
    p.setXYZ(
      i,
      x * (1 + 0.036 * cheek),
      y,
      z + Math.max(0, Math.sign(z)) * 0.004 * cheek,
    );
  }
  profile.computeVertexNormals();
  const face = mesh(
    profile,
    new T.MeshStandardMaterial({ map: faceTexture, roughness: 0.77 }),
    0,
    0,
    0,
    upper,
  );
  const gaze = neck(face, head, new T.Vector3(0, 0.558, 0), 0.454, 0.515);
  // Same landmarks, independent eyelids. Never lip-sync Sofia's speech.
  const pose = expressions(gaze, "Sunny");
  // Anchor the bubble to the lips in head space. A short recoil ends
  // each breath, timed to the glance away from the shelf.
  const gum = mesh(
    new T.SphereGeometry(1, 32, 20),
    new T.MeshStandardMaterial({
      color: 0xff9ec6,
      roughness: 0.23,
      emissive: 0x240c13,
    }),
    0,
    0.017,
    0.145,
    gaze,
  );
  gum.castShadow = false;

  // Relaxed ivory tee, tailored bib, reinforced edges and utility pocket.
  form(
    upper,
    cotton,
    [
      [-0.081, 0.162, 0.13],
      [0.045, 0.154, 0.117],
      [0.16, 0.16, 0.12],
      [0.235, 0.176, 0.145],
      [0.315, 0.187, 0.136],
      [0.369, 0.186, 0.114],
      [0.411, 0.143, 0.098],
      [0.45, 0.096, 0.083],
      [0.461, 0.073, 0.064],
    ],
    0.003,
  );
  form(
    upper,
    thread,
    [
      [0.438, 0.107, 0.095],
      [0.446, 0.108, 0.094],
      [0.467, 0.087, 0.078],
      [0.462, 0.073, 0.064],
    ],
    0.001,
  );
  form(
    torso,
    apron,
    [
      [0.682, 0.235, 0.197],
      [0.699, 0.235, 0.197],
      [0.837, 0.234, 0.192],
      [0.9, 0.227, 0.183],
      [0.945, 0.186, 0.164],
      [0.993, 0.172, 0.14],
    ],
    0.003,
  );
  form(
    upper,
    apron,
    [
      [0.04, 0.177, 0.14],
      [0.086, 0.178, 0.14],
    ],
    0.001,
  );
  const bib = new T.PlaneGeometry(0.32, 0.33, 24, 16);
  const pts = bib.attributes.position;
  for (let i = 0; i < pts.count; i++) {
    const t = pts.getY(i) / 0.33 + 0.5,
      x = pts.getX(i) * (1 - 0.29 * t);
    pts.setXYZ(
      i,
      x,
      0.044 + 0.33 * t,
      0.153 +
        0.022 * Math.sin(t * Math.PI) -
        1.78 * x * x +
        0.002 * Math.sin(x * 75),
    );
  }
  bib.computeVertexNormals();
  mesh(bib, apron, 0, 0, 0, upper);
  for (const s of [-1, 1]) {
    cord(
      upper,
      [
        [s * 0.099, 0.364, 0.139],
        [s * 0.111, 0.42, 0.089],
        [s * 0.105, 0.434, 0.005],
        [s * 0.12, 0.391, -0.089],
        [s * 0.136, 0.27, -0.112],
        [s * 0.104, 0.062, -0.117],
      ],
      0.015,
      apron,
    );
    oval(s * 0.099, 0.354, 0.141, 0.008, 0.008, 0.004, gold, upper);
  }
  box(torso, 0, 0.825, 0.188, 0.224, 0.117, 0.013, apron);
  box(torso, 0, 0.88, 0.196, 0.224, 0.004, 0.004, 0xa6b39a);
  box(torso, 0.064, 0.832, 0.196, 0.003, 0.106, 0.003, 0xa6b39a);
  label(upper, 0.023, 0.282, 0.18, 0.143, 0.068, (c, w, h) => {
    c.fillStyle = "#f8efda";
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.fillStyle = "#14462e";
    c.font = "bold 44px sans-serif";
    c.fillText("HOLY FOODS", w / 2, 58);
    c.font = "italic bold 128px Georgia";
    c.fillText("Sunny", w / 2, h - 56);
  });
  // Curve the team print around the back of the uniform so the employee
  // is recognizable from the entrance while facing the shelves.
  const backPrint = label(upper, 0, 0, 0, 0.252, 0.252, (c, w, h) => {
    c.fillStyle = "#104934";
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.fillStyle = "#fff7df";
    c.font = "bold 117px Georgia";
    c.fillText("HOLY", w / 2, 179);
    c.font = "bold 117px Georgia";
    c.fillText("FOODS", w / 2, 277);
    c.fillStyle = "#cdddab";
    c.fillRect(51, 323, w - 102, 4);
    c.font = "bold 46px sans-serif";
    c.fillText("TEAM MEMBER", w / 2, 397);
  });
  const back = new T.PlaneGeometry(0.252, 0.272, 22, 18),
    verts = back.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const dx = verts.getX(i),
      y = verts.getY(i) + 0.217;
    const r = 0.175 + 0.012 * Math.sin(6 * y);
    const d = 0.139 + 0.023 * Math.sin(((y - 0.081) * Math.PI) / 0.272);
    verts.setXYZ(i, -dx, y, -d * Math.sqrt(1 - (dx / r) ** 2));
  }
  back.computeVertexNormals();
  backPrint.geometry.dispose();
  backPrint.geometry = back;
  // Cuffed jeans, mismatched stance, canvas low tops and laces.
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = group(0.107 * s, 0.867, -s * 0.048, torso);
    const knee = group(0, -0.406, 0, leg),
      foot = group(0, -0.384, 0, knee);
    legs.push({ leg, knee, foot, s });
    leg.rotation.y = 0.27 * s;
    form(
      leg,
      denim,
      [
        [-0.459, 0.038, 0.04],
        [-0.434, 0.071, 0.079, 0.009],
        [-0.385, 0.075, 0.079, 0.012],
        [-0.31, 0.081, 0.087],
        [-0.11, 0.095, 0.102],
        [0.035, 0.092, 0.091],
      ],
      0.003,
    );
    form(
      knee,
      denim,
      [
        [-0.31, 0.072, 0.077],
        [-0.268, 0.071, 0.074],
        [-0.201, 0.064, 0.071],
        [-0.094, 0.075, 0.082],
        [-0.028, 0.071, 0.079, 0.009],
        [0.015, 0.074, 0.076, 0.01],
        [0.059, 0.05, 0.059],
      ],
      0.003,
    );
    form(knee, trim, [
      [-0.326, 0.075, 0.079],
      [-0.322, 0.077, 0.081],
      [-0.274, 0.076, 0.08],
      [-0.271, 0.067, 0.069],
    ]);
    form(
      knee,
      thread,
      [
        [-0.384, 0.049, 0.052],
        [-0.274, 0.054, 0.056],
      ],
      0.0007,
    );
    oval(0, 0, 0.047, 0.075, 0.067, 0.147, 0x263e42, foot);
    oval(0, -0.042, 0.047, 0.077, 0.035, 0.15, thread, foot);
    oval(0, -0.018, 0.142, 0.069, 0.032, 0.057, thread, foot);
    for (let i = 0; i < 4; i++)
      box(
        foot,
        0,
        0.065 - 0.005 * i,
        0.046 + 0.022 * i,
        0.087,
        0.008,
        0.008,
        thread,
      ).rotation.y = (i % 2 ? 1 : -1) * 0.16;
    batch(foot);
    batch(knee);
    batch(leg);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sleeve = group(0, 0, 0, torso),
      arm = group(0, 0, 0, torso),
      palm = group(0, 0, 0, torso);
    form(
      sleeve,
      skin,
      [
        [-0.332, 0.001, 0.001],
        [-0.319, 0.043, 0.044],
        [-0.299, 0.047, 0.046],
        [-0.158, 0.059, 0.058],
        [-0.092, 0.062, 0.067],
      ],
      0,
    );
    form(sleeve, cotton, [
      [-0.202, 0.06, 0.062],
      [-0.196, 0.073, 0.072],
      [-0.143, 0.074, 0.073],
      [-0.05, 0.082, 0.084],
      [0.01, 0.077, 0.074],
      [0.049, 0.055, 0.049],
      [0.067, 0.003, 0.003],
    ]);
    for (let i = 0; i < 2; i++)
      form(
        sleeve,
        i ? 0xd58148 : 0x317581,
        [
          [-0.189 + 0.016 * i, 0.075, 0.075],
          [-0.182 + 0.016 * i, 0.075, 0.075],
        ],
        0,
      );
    form(
      arm,
      skin,
      [
        [-0.266, 0.027, 0.033],
        [-0.222, 0.031, 0.034],
        [-0.154, 0.039, 0.043],
        [-0.068, 0.049, 0.05],
        [-0.009, 0.046, 0.048],
        [0.018, 0.037, 0.039],
        [0.039, 0.002, 0.003],
      ],
      0,
    );
    for (let i = 0; i < 3; i++)
      form(
        arm,
        [0x269d9b, thread, gold][i],
        [
          [-0.244 + i * 0.011, 0.034, 0.037],
          [-0.236 + i * 0.011, 0.034, 0.037],
        ],
        0,
      );
    oval(0, 0, 0.033, 0.039, 0.026, 0.057, skin, palm);
    for (let j = 0; j < 4; j++)
      oval(
        (j - 1.5) * 0.017,
        0,
        0.088,
        0.009,
        0.013,
        0.028 + (j % 3) * 0.005,
        skin,
        palm,
      );
    oval(-0.035 * s, 0.009, 0.054, 0.015, 0.017, 0.032, skin, palm).rotation.y =
      -0.31 * s;
    oval(0, 0, 0, 0.046, 0.046, 0.046, skin, arm);
    batch(sleeve);
    batch(arm);
    batch(palm);
    arms.push({ s, sleeve, arm, palm });
  }

  // The supporting arm cradles a corrugated carton against the apron.
  const carton = group(-0.066, 0.881, 0.345, torso);
  const kraft = material(0xd2a273, maps.cotton);
  box(carton, 0, -0.094, 0, 0.41, 0.016, 0.249, kraft);
  for (const s of [-1, 1]) {
    box(carton, 0, 0, s * 0.119, 0.41, 0.182, 0.01, kraft);
    box(carton, s * 0.2, 0, 0, 0.01, 0.182, 0.241, kraft);
    box(carton, s * 0.216, 0.059, 0, 0.009, 0.072, 0.23, kraft).rotation.z =
      0.39 * s;
  }
  label(carton, 0.206, 0, 0, 0.196, 0.12, (c, w, h) => {
    c.fillStyle = "#bc8d57";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#2e4234";
    c.font = "bold 58px sans-serif";
    c.fillText("HF  /  07", 28, 75);
    c.font = "bold 38px sans-serif";
    c.fillText("RESTOCK  ↑↑", 28, 142);
    for (let i = 0; i < 69; i++) c.fillRect(29 + i * 6, 181, 1 + (i % 4), 73);
  }).rotation.y = Math.PI / 2;
  batch(carton);
  shade(0, 0.008, 0, 1.08, 0.72, person);
  // Match the exact east-facing package at hand height, including the
  // different shelf-centre heights of a slim can and a tall bag.
  const deliveries = new Map();
  for (const stop of restockStops) {
    const choices = stock.units
      .filter(
        (u) =>
          u.name === stop.product &&
          u.side === 1 &&
          u.home.y > 1.08 &&
          u.home.y < 1.2 &&
          Math.abs(u.home.z - stop.z - 0.09) < 0.2,
      )
      .sort(
        (a, b) =>
          Math.abs(a.home.z - stop.z - 0.15) -
          Math.abs(b.home.z - stop.z - 0.15),
      );
    if (!choices.length) continue;
    const parcel = choices[0].model.clone();
    parcel.name = "Stocking " + stop.product;
    parcel.visible = false;
    parcel.rotation.y = Math.PI;
    torso.add(parcel);
    deliveries.set(stop, { choices, parcel, spec: packSpec(choices[0]) });
  }
  // Two spare packs sit inside the carton, clear of the active hand.
  for (const [name, x, z] of [
    ["Graham crackers", -0.1, -0.054],
    ["Pretzels", -0.1, 0.036],
  ]) {
    const item = stock.units.find((u) => u.name === name);
    if (!item) continue;
    const spare = item.model.clone();
    spare.position.set(x, -0.084 + packSpec(item).height / 2, z);
    spare.rotation.set(0, Math.PI, 0);
    carton.add(spare);
  }
  const down = new T.Vector3(0, -1, 0);
  const shoulder = new T.Vector3(),
    wrist = new T.Vector3(),
    axis = new T.Vector3(),
    elbow = new T.Vector3(),
    pole = new T.Vector3();
  function reach({ s, sleeve, arm, palm }, x, y, z) {
    shoulder
      .set(s * 0.185, 0.347, 0)
      .applyQuaternion(upper.quaternion)
      .add(upper.position);
    wrist.set(x, y, z);
    axis.subVectors(wrist, shoulder);
    const d = Math.min(0.56, axis.length());
    axis.normalize();
    // Intersect the two arm-length spheres in the elbow's bending plane.
    const along = (0.305 ** 2 - 0.26 ** 2 + d * d) / (2 * d);
    pole.set(s * 0.76, -1, -0.38);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    elbow
      .copy(shoulder)
      .addScaledVector(axis, along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, 0.305 ** 2 - along ** 2)));
    sleeve.position.copy(shoulder);
    sleeve.quaternion.setFromUnitVectors(
      down,
      axis.subVectors(elbow, shoulder).normalize(),
    );
    arm.position.copy(elbow);
    arm.quaternion.setFromUnitVectors(
      down,
      axis.subVectors(wrist, elbow).normalize(),
    );
    palm.position.copy(wrist);
  }
  const route = restockRoute(person.position);
  const { smoothstep: smooth, damp, lerp, clamp } = T.MathUtils;
  let warning = 0,
    stride = 0,
    walk = 0,
    glance = 0,
    delivery,
    facing;
  // As the new pack goes in, the previous one slides back into the recess.
  // Leave ownership and the stock transform untouched. The hand copy and
  // front instance trade places at the exact same pose on release.
  const tucked = new T.Matrix4();
  let shifted = 0;
  function makeSpace(distance) {
    if (shifted === distance) return;
    shifted = distance;
    if (!facing || facing.away) return;
    for (const { batch, index } of facing.parts) {
      tucked.copy(batch.poses[index]);
      tucked.elements[12] -= distance;
      batch.instances.setMatrixAt(index, tucked);
      batch.instances.instanceMatrix.needsUpdate = true;
    }
  }
  function reset() {
    makeSpace(0);
    route.reset();
    warning = stride = walk = glance = 0;
    for (const entry of deliveries.values()) entry.parcel.visible = false;
    delivery = facing = null;
    update(0, person.position);
  }
  function update(dt, view, talking = false, neighbours = []) {
    const state = route.update(dt, view, neighbours, talking);
    const t = state.time,
      working = state.phase === "shelve";
    person.rotation.y = state.heading;
    warning = damp(warning, talking ? 1 : 0, 12, dt);
    walk = damp(walk, state.speed, 13, dt);
    stride += state.travel / 1.04;
    const swing = Math.sin(stride * 2 * Math.PI) * walk;
    torso.position.y = -(0.022 + 0.019 * Math.cos(stride * 4 * Math.PI)) * walk;
    torso.position.x = 0.016 * swing;
    for (const { leg, knee, foot, s } of legs) {
      // A planted shoe retreats at walking speed, then rises and swings
      // forward. Solve the knee angles from the desired ankle position.
      const phase = (stride + (s === 1 ? 0.5 : 0)) % 1;
      const airborne = Math.max(0, 2 * phase - 1);
      const lift = 0.085 * Math.sin(Math.PI * airborne) ** 2 * walk;
      const reach =
        phase < 0.5
          ? 0.26 - phase * 1.04
          : -0.26 + 0.52 * smooth(airborne, 0, 1);
      const z = reach * walk,
        height = 0.79 + torso.position.y - lift;
      const span = Math.min(0.79, Math.hypot(z, height));
      const bend = Math.acos(
        clamp(
          (span * span - 0.406 ** 2 - 0.384 ** 2) / (2 * 0.406 * 0.384),
          -1,
          1,
        ),
      );
      leg.rotation.x =
        -Math.atan2(z, height) -
        Math.atan2(0.384 * Math.sin(bend), 0.406 + 0.384 * Math.cos(bend));
      leg.position.z = -s * 0.048 * (1 - walk);
      leg.rotation.y = s * (0.27 - 0.24 * walk);
      knee.rotation.x = bend;
      foot.rotation.x =
        -leg.rotation.x - bend + 0.13 * Math.sin(2 * Math.PI * airborne) * walk;
    }
    const next = working ? deliveries.get(state.stop) : null;
    if (next !== delivery) {
      makeSpace(0);
      if (delivery) delivery.parcel.visible = false;
      delivery = next;
      facing = delivery?.choices.find(
        (f) => !f.away && stock.selected() !== f.id,
      );
    }
    if (facing && (facing.away || stock.selected() === facing.id)) {
      makeSpace(0);
      facing = null;
    }
    const lift = smooth(t, 0.46, 1.26),
      push = smooth(t, 1.19, 2.13),
      pull = smooth(t, 2.55, 3.32);
    const extend = facing ? push * (1 - pull) : 0;
    const breath = state.breath * (1 - warning);
    glance = damp(glance, state.near && (!extend || breath) ? 1 : 0, 5, dt);
    gum.visible = breath > 0.05;
    const radius = 0.066 * breath;
    gum.position.set(0.004, 0.017 + 0.009 * breath, 0.139 + radius * 0.86);
    gum.scale.set(radius * 1.04, radius, radius * 1.03);
    pose(
      performance.now(),
      0.34 * (1 - breath) * (1 - warning),
      0.15 * breath,
      warning,
    );
    const look =
      Math.atan2(view.x - person.position.x, view.z - person.position.z) -
      state.heading;
    const target = Math.atan2(Math.sin(look), Math.cos(look));
    const attention = Math.max(glance, warning);
    upper.rotation.y = 0.18 * (1 - walk) - 0.28 * extend + 0.084 * swing;
    upper.rotation.x = 0.085 + 0.15 * extend;
    gaze.rotation.y = damp(
      gaze.rotation.y,
      lerp(
        0.12 + 0.16 * extend,
        clamp(target - upper.rotation.y, -1.13, 1.13),
        attention,
      ),
      9,
      dt,
    );
    gaze.rotation.x = lerp(
      0.09 + 0.33 * (1 - walk) * (1 - lift + pull),
      -0.08,
      attention,
    );
    carton.position.y = 0.881 + 0.009 * swing;
    carton.rotation.z = 0.022 * swing;
    const startY = 0.798 + (delivery?.spec.height ?? 0.2) / 2;
    const peak = (facing?.home.y ?? 1.16) + 0.077;
    const place = smooth(t, 2.12, 2.39);
    const x = lerp(
      0.031,
      (facing?.home.z ?? person.position.z) - person.position.z,
      extend,
    );
    const y = lerp(lerp(startY, peak, lift) - 0.077 * place, 0.944, pull);
    const z = lerp(
      0.345,
      person.position.x - (facing?.home.x ?? person.position.x - 0.45),
      extend,
    );
    if (delivery) {
      const parcel = delivery.parcel;
      parcel.visible = !!facing && t < 2.39;
      parcel.position.set(x, y, z);
      makeSpace(
        parcel.visible
          ? Math.min(0.094, delivery.spec.depth + 0.004) *
              smooth(push, 0.5, 0.92)
          : 0,
      );
      parcel.rotation.x = -0.114 * lift * (1 - push);
    }
    reach(arms[0], -0.19, carton.position.y - 0.116, 0.246);
    const grip = delivery?.spec.width / 2 || 0.08;
    const hold = facing ? smooth(t, 0.03, 0.43) * (1 - pull) : 0;
    reach(
      arms[1],
      lerp(0.186, x + grip + 0.012, hold),
      lerp(0.928 + 0.008 * swing, y + 0.004, hold),
      lerp(0.273, z - 0.089, hold),
    );
    arms[1].palm.rotation.z = -1.24;
  }
  reset();
  // Render the actual clerk once for the phone, without changing her route,
  // expressions or the player's camera. Reuse the game's WebGL context.
  let photo;
  function contactPhoto(renderer) {
    if (photo) return photo;
    const set = new T.Scene();
    set.background = new T.Color(0x9bd3b2);
    const key = new T.DirectionalLight(0xfff0df, 2.2);
    key.position.set(1, 2, 3);
    set.add(new T.HemisphereLight(0xfff8ea, 0xffe2cb, 1.65), key);
    const camera = new T.OrthographicCamera(-.24, .24, .24, -.24, .02, 2);
    camera.position.set(0, 1.54, 1);
    const target = new T.WebGLRenderTarget(160,160,{colorSpace:T.SRGBColorSpace});
    const previous = renderer.getRenderTarget();
    const angles = upper.rotation.clone(), look = gaze.rotation.clone();
    const size = gum.scale.clone(), location = gum.position.clone(), visible = gum.visible;
    try {
      set.add(upper);
      upper.rotation.set(0,-.17,0);
      gaze.rotation.set(-.04,.32,0);
      gum.visible = true;
      gum.scale.setScalar(.05);
      gum.position.set(.004,.017,.19);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(set,camera);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = target.width;
      const ctx = canvas.getContext("2d");
      const pixels = ctx.createImageData(canvas.width,canvas.height);
      renderer.readRenderTargetPixels(target,0,0,canvas.width,canvas.height,
        new Uint8Array(pixels.data.buffer));
      ctx.putImageData(pixels,0,0);
      // WebGL reads the bottom row first.
      const upright = canvas.cloneNode();
      const draw = upright.getContext("2d");
      draw.translate(0,canvas.height);
      draw.scale(1,-1);
      draw.drawImage(canvas,0,0);
      photo = upright.toDataURL();
      return photo;
    } finally {
      renderer.setRenderTarget(previous);
      target.dispose();
      torso.add(upper);
      upper.rotation.copy(angles);
      gaze.rotation.copy(look);
      gum.visible = visible;
      gum.scale.copy(size);
      gum.position.copy(location);
      upper.updateWorldMatrix(true,true);
    }
  }
  return {
    contactPhoto,
    person,
    update,
    reset,
    get status() {
      return {
        ...route.state,
        product: facing?.name,
        xyz: person.position.toArray(),
      };
    },
  };
}
