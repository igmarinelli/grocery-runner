import { restockSpot } from "./aisles.js";
import * as T from "three";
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
  const upper = group(0, 0.925, 0, person);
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
    person,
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
  box(person, 0, 0.825, 0.188, 0.224, 0.117, 0.013, apron);
  box(person, 0, 0.88, 0.196, 0.224, 0.004, 0.004, 0xa6b39a);
  box(person, 0.064, 0.832, 0.196, 0.003, 0.106, 0.003, 0xa6b39a);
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
  for (const s of [-1, 1]) {
    const leg = group(0.107 * s, 0.867, -s * 0.048, person);
    leg.rotation.y = 0.27 * s;
    form(
      leg,
      denim,
      [
        [-0.716, 0.072, 0.077],
        [-0.674, 0.071, 0.074],
        [-0.607, 0.064, 0.071],
        [-0.5, 0.075, 0.082],
        [-0.434, 0.071, 0.079, 0.009],
        [-0.385, 0.075, 0.079, 0.012],
        [-0.31, 0.081, 0.087],
        [-0.11, 0.095, 0.102],
        [0.035, 0.092, 0.091],
      ],
      0.003,
    );
    form(leg, trim, [
      [-0.732, 0.075, 0.079],
      [-0.728, 0.077, 0.081],
      [-0.68, 0.076, 0.08],
      [-0.677, 0.067, 0.069],
    ]);
    form(
      leg,
      thread,
      [
        [-0.789, 0.049, 0.052],
        [-0.68, 0.054, 0.056],
      ],
      0.0007,
    );
    oval(0, -0.79, 0.047, 0.075, 0.067, 0.147, 0x263e42, leg);
    oval(0, -0.832, 0.047, 0.077, 0.035, 0.15, thread, leg);
    oval(0, -0.808, 0.142, 0.069, 0.032, 0.057, thread, leg);
    for (let i = 0; i < 4; i++)
      box(
        leg,
        0,
        -0.725 - 0.005 * i,
        0.046 + 0.022 * i,
        0.087,
        0.008,
        0.008,
        thread,
      ).rotation.y = (i % 2 ? 1 : -1) * 0.16;
    batch(leg);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sleeve = group(0, 0, 0, person),
      arm = group(0, 0, 0, person),
      palm = group(0, 0, 0, person);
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
  const carton = group(-0.066, 0.881, 0.345, person);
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
    c.fillText("SNACKS   ↑↑", 28, 142);
    for (let i = 0; i < 69; i++) c.fillRect(29 + i * 6, 181, 1 + (i % 4), 73);
  }).rotation.y = Math.PI / 2;
  batch(carton);
  shade(0, 0.008, 0, 1.08, 0.72, person);
  // The handheld copy is a work prop only, slipped behind its matching
  // facing on delivery. Never move a selectable instance or claim its ID.
  const facings = stock.units.filter(
    (u) =>
      u.name === restockSpot.product &&
      u.side === 1 &&
      Math.abs(u.home.y - 1.16) < 0.02 &&
      Math.abs(u.home.z - restockSpot.z - 0.08) < 0.2,
  );
  const parcel = facings[0]?.model.clone() ?? new T.Group();
  person.add(parcel);
  parcel.visible = false;
  parcel.rotation.y = Math.PI;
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
  const smooth = T.MathUtils.smoothstep;
  let previous = -1,
    facing,
    lastUpdate = 0, warning = 0;
  function update(time, view, talking = false) {
    warning = time < lastUpdate ? 0 : T.MathUtils.damp(warning, talking ? 1 : 0, 12, time - lastUpdate);
    lastUpdate = time;
    const t = time % 5;
    if (t < previous || previous === -1) {
      facing = facings.find((f) => !f.away && stock.selected() !== f.id);
    }
    previous = t;
    if (facing && (facing.away || stock.selected() === facing.id))
      facing = null;
    const lift = smooth(t, 0.72, 1.53);
    const push = smooth(t, 1.43, 2.38);
    const pull = smooth(t, 2.72, 3.8);
    const extend = push * (1 - pull);
    const glance = Math.max(warning, smooth(t, 3.14, 4.14) * (1 - smooth(t, 4.24, 5)));
    const breath = (1 - warning) * smooth(t, 3.08, 4.14) * (1 - smooth(t, 4.45, 4.55));
    const radius = 0.065 * breath;
    gum.visible = radius > 0.004;
    gum.position.set(0.004, 0.017 + 0.009 * breath, 0.139 + radius * 0.86);
    gum.scale.set(radius * 1.04, radius, radius * 1.03);
    pose(performance.now(), 0.34 * (1 - breath) * (1 - warning), 0.15 * breath, warning);
    const look = Math.atan2(
      view.z - person.position.z,
      person.position.x - view.x,
    );
    upper.rotation.y = 0.36 - 0.31 * extend + 0.15 * glance;
    upper.rotation.x = 0.12 + 0.09 * extend;
    gaze.rotation.y =
      0.14 + 0.26 * extend + glance * T.MathUtils.clamp(look, -1.23, 1.23);
    gaze.rotation.x = T.MathUtils.lerp(0.49 - 0.36 * lift + 0.36 * pull - 0.52 * glance, -0.035, warning);
    const x =
      0.036 +
      ((facing ? facing.home.z - person.position.z : 0.18) - 0.036) * extend;
    const y =
      0.905 + 0.317 * lift - 0.062 * smooth(t, 2.27, 2.51) - 0.255 * pull;
    const z = 0.343 + 0.327 * extend;
    parcel.visible = !!facing && t < 2.4;
    parcel.position.set(x, y, z + 0.099 * smooth(t, 2.24, 2.4));
    reach(arms[0], -0.19, 0.765, 0.246);
    reach(arms[1], x + 0.082, y + 0.045, z - 0.106);
    arms[1].palm.rotation.z = -1.24;
  }
  update(0, person.position);
  return { person, update };
}
