import { cutVegetables } from "./cut-vegetables.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { money } from "./market-data.js";

// Open case. All product dimensions, moulds and pack graphics are local to
// this department. Build each pack once, then let stock instance its parts.
export function chiller({
  s,
  g,
  group,
  box,
  cyl,
  mesh,
  oval,
  panel,
  paint,
  metal,
  brushed,
  stock,
  shade,
  rng,
  lumber,
  warm,
}) {
  const w = s.width,
    bay = w / s.products.length;
  const finish = (color, roughness = 0.5, options = {}) =>
    new T.MeshStandardMaterial({ color, roughness, ...options });
  const printed = (map) => finish(0xffffff, 0.48, { map });
  const shell = finish(0xe1f8ff, 0.1, {
    transparent: true,
    opacity: 0.145,
    depthWrite: false,
    metalness: 0.22,
  });
  const rim = finish(0xe1f8ff, 0.19, {
    transparent: true,
    opacity: 0.49,
    depthWrite: false,
  });
  const trim = finish(0x243b3d, 0.43, { metalness: 0.38 });
  const lamp = new T.MeshBasicMaterial({ color: 0xe9fbff });
  const paper = finish(0xc3bb99, 0.88, {
    map: paint(128, 128, (c) => {
      c.fillStyle = "#f6f7ef";
      c.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 3200; i++) {
        c.fillStyle = i % 2 ? "#4d37161f" : "#ffffffb0";
        c.fillRect(rng() * 128, rng() * 128, 2, 1);
      }
    }),
  });
  const leaf = finish(0x468039, 0.72);
  const juice = finish(0xffac20, 0.21);
  const seeds = paint(512, 256, (c) => {
    const glow = c.createLinearGradient(0, 0, 0, 256);
    glow.addColorStop(0, "#ff9730");
    glow.addColorStop(0.24, "#f03723");
    glow.addColorStop(0.7, "#b91319");
    glow.addColorStop(1, "#810d1b");
    c.fillStyle = glow;
    c.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 22; i++) {
        const x = 23.3 * i + (j % 2) * 11,
          y = 16 + j * 19 + rng() * 5;
        const d = c.createRadialGradient(x, y, 0, x, y, 8);
        d.addColorStop(0, "#820921");
        d.addColorStop(0.6, "#90081b77");
        d.addColorStop(1, "#ff512100");
        c.fillStyle = d;
        c.fillRect(x - 9, y - 9, 18, 18);
        c.fillStyle = "#ffbc60";
        c.beginPath();
        c.ellipse(x, y, 1.8, 3.8, 0.12, 0, Math.PI * 2);
        c.fill();
      }
  });
  const flesh = finish(0xffffff, 0.32, {
    map: seeds,
    bumpMap: seeds,
    bumpScale: 0.0005,
  });
  const berryShape = new T.LatheGeometry(
    [
      [0, -30],
      [6, -28],
      [16, -17],
      [23, -2],
      [24, 9],
      [22, 16],
      [16, 21],
      [0, 20],
    ].map(([x, y]) => new T.Vector2(x * 0.001, y * 0.001)),
    14,
  );
  const eggs = [0xe9ad76, 0xd78e58, 0xffefd7].map((c) => finish(c, 0.66));
  const eggShape = new T.LatheGeometry(
    Array.from({ length: 20 }, (_, i) => {
      const a = (i / 19) * Math.PI;
      return new T.Vector2(
        0.03 * Math.sin(a) * (1 + 0.12 * Math.cos(a)),
        -0.042 * Math.cos(a),
      );
    }),
    22,
  );
  const { wrap, wrapper } = wrapTools({ mesh, paint });
  const decal = (m, y, z, width, height, mat) =>
    mesh(new T.PlaneGeometry(width, height), mat, 0, y, z, m);
  function carton(m, variation = 0) {
    for (let i = 0; i < 6; i++) {
      const x = ((i % 3) - 1) * 0.077,
        z = i < 3 ? -0.039 : 0.039;
      cyl(x, -0.027, z, 0.039, 0.05, paper, m, 0.029);
      mesh(
        eggShape,
        eggs[(i * 5 + 1 + variation) % 3],
        x,
        0.008,
        z,
        m,
      ).rotation.z = (rng() - 0.5) * 0.24;
    }
    box(0, -0.008, 0, 0.241, 0.015, 0.167, paper, m, 0.006);
    box(0, -0.024, 0.082, 0.237, 0.044, 0.008, paper, m, 0.003);
    for (const dir of [-1, 1])
      cyl(dir * 0.039, 0.004, 0, 0.009, 0.057, paper, m, 0.021);
    const lid = group(0, -0.005, -0.078, m);
    lid.rotation.x = -0.23;
    box(0, 0.067, 0, 0.239, 0.138, 0.014, paper, lid, 0.006);
    const label = wrapper(
      "Eggs",
      "#125241",
      "Clover Hill",
      "6 LARGE   •   FREE RANGE",
      "#fff2ca",
    );
    decal(lid, 0.069, 0.0078, 0.218, 0.125, label);
    decal(m, -0.024, 0.0865, 0.202, 0.04, label);
    return [0.052, 4, 0.265];
  }
  function florets(m, white) {
    return cutVegetables({
      m,
      white,
      mesh,
      box,
      cyl,
      group,
      rng,
      paint,
      printed,
      shell,
      rim,
      decal,
    });
  }
  function berries(m) {
    box(0, 0, 0, 0.228, 0.141, 0.161, shell, m, 0.014);
    for (const y of [-0.064, 0.018, 0.062])
      box(0, y, 0, 0.23, 0.004, 0.163, rim, m, 0.002);
    for (let i = -5; i <= 5; i++)
      box(i * 0.019, -0.026, 0.08, 0.003, 0.067, 0.004, rim, m);
    for (let layer = 0; layer < 2; layer++)
      for (let i = 0; i < 8; i++) {
        const a = group(
          ((i % 4) - 1.5) * 0.051,
          -0.028 + 0.055 * layer,
          i < 4 ? -0.036 : 0.036,
          m,
        );
        a.rotation.set((rng() - 0.5) * 0.66, rng() * 6, (rng() - 0.5) * 0.83);
        mesh(berryShape, flesh, 0, 0, 0, a);
        for (let j = 0; j < 4; j++) {
          const t = Math.PI * 0.5 * j;
          oval(
            0.009 * Math.sin(t),
            0.021,
            0.009 * Math.cos(t),
            0.006,
            0.002,
            0.013,
            leaf,
            a,
          ).rotation.y = t;
        }
      }
    const label = wrapper(
      "Berries",
      "#a32036",
      "Meadow Lane",
      "HAND PICKED",
      "#fff8e2",
    );
    decal(m, 0, 0.083, 0.102, 0.069, label);
    decal(m, 0.071, 0, 0.118, 0.074, label).rotation.x = -Math.PI / 2;
    return [0.071, 5, 0.235];
  }
  function bottle(m) {
    const profile = [
      [0, -0.145],
      [0.049, -0.145],
      [0.057, -0.14],
      [0.061, -0.127],
      [0.061, 0.036],
      [0.059, 0.059],
      [0.054, 0.073],
      [0.031, 0.102],
      [0.029, 0.11],
      [0.029, 0.129],
      [0, 0.13],
    ];
    mesh(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        32,
      ),
      juice,
      0,
      0,
      0,
      m,
    );
    wrap(
      m,
      0.0618,
      0.0618,
      0.144,
      wrapper(
        "Orange",
        "#214b2f",
        "Sun Grove",
        "100% JUICE   •   16 FL OZ",
        "#fff1c8",
        true,
      ),
      -0.038,
    );
    for (const y of [-0.123, 0.042, 0.054]) cyl(0, y, 0, 0.062, 0.005, rim, m);
    cyl(0, 0.116, 0, 0.034, 0.007, leaf, m);
    cyl(0, 0.134, 0, 0.035, 0.025, leaf, m);
    return [0.145, 8, 0.142];
  }
  // Merge the many parts of a carton or punnet into one surface per material.
  // Distinct product keys prevent layers of different packs sharing a batch.
  function batch(model, key) {
    const groups = new Map();
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      if (!o.isMesh) return;
      const geom = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geom.applyMatrix4(o.matrixWorld);
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material).push(geom);
    });
    model.clear();
    for (const [mat, parts] of groups) {
      const shape = mergeGeometries(parts);
      shape.parameters = { pack: key };
      mesh(shape, mat, 0, 0, 0, model);
      parts.forEach((q) => q.dispose());
    }
  }
  const grille = printed(
    paint(1024, 512, (c, w, h) => {
      c.fillStyle = "#475c5e";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#243437";
      for (let i = 0; i < w; i += 8)
        for (let j = 0; j < h; j += 7) c.fillRect(i, j, 4, 3);
    }),
  );
  // The old sides, canopy, back and kick plate shared the same outer
  // face. Fit the side skins between the rails, with a recessed back.
  const sideSkin = new T.MeshLambertMaterial({
    map: brushed.map,
    color: 0xc4d2d1,
  });
  const innerWidth = w - 0.088;
  box(0, 1.145, -0.427, innerWidth, 1.708, 0.143, trim, g);
  box(0, 1.145, -0.344, innerWidth, 1.7, 0.027, grille, g);
  box(0, 0.147, 0.05, w, 0.295, 1.06, trim, g, 0.02);
  box(0, 0.166, 0.585, w - 0.16, 0.139, 0.014, grille, g);
  box(0, 2.048, 0.058, w, 0.104, 1.095, lumber[3], g, 0.011);
  box(0, 1.985, 0.423, w - 0.09, 0.019, 0.106, lamp, g);
  for (const sign of [-1, 1]) {
    box(
      sign * (w / 2 - 0.022),
      1.145,
      0.039,
      0.044,
      1.716,
      1.084,
      sideSkin,
      g,
      0.004,
    );
    box(
      sign * (w / 2 - 0.024),
      1.145,
      0.59,
      0.056,
      1.716,
      0.038,
      trim,
      g,
      0.004,
    );
    box(sign * (w / 2 - 0.024), 1.145, 0.61, 0.01, 1.659, 0.004, warm, g);
  }
  const levels = [0.356, 0.774, 1.192, 1.61];
  for (const y of levels) {
    stock.block.push(
      box(0, y - 0.023, 0.095, w - 0.088, 0.046, 0.967, brushed, g),
    );
    box(0, y - 0.043, 0.592, w - 0.08, 0.086, 0.041, trim, g);
    box(0, y - 0.089, 0.546, w - 0.11, 0.008, 0.072, lamp, g);
    box(0, y - 0.006, 0.614, w - 0.09, 0.005, 0.005, metal, g);
  }
  const makers = {
    Eggs: carton,
    "Cut broccoli": (m) => florets(m, false),
    "Cut cauliflower": (m) => florets(m, true),
    Strawberries: berries,
    "Orange juice": bottle,
  };
  for (const p of s.products) {
    const pack = new T.Group();
    const [rise, maxCount, spacing] = makers[p.name](pack);
    const count = Math.min(maxCount, Math.floor(bay / spacing));
    batch(pack, p.name);
    const variants = [pack];
    if (makers[p.name] === carton) {
      for (let i = 1; i < 3; i++) {
        const alternate = new T.Group();
        carton(alternate, i);
        batch(alternate, p.name + i);
        variants.push(alternate);
      }
    }
    for (const y of levels) {
      panel(
        p.u,
        y - 0.043,
        0.614,
        bay * 0.81,
        0.064,
        "#fdf8e8",
        [[p.name + "    " + money(p.cents), 0.51, 0.64, "800", "#133d33"]],
        g,
      );
      for (let j = 0; j < count; j++) {
        const u = p.u + (j - (count - 1) / 2) * spacing;
        const m = variants[(j + levels.indexOf(y)) % variants.length].clone();
        g.add(m);
        m.position.set(u, y + rise, 0.487);
        m.rotation.y = (rng() - 0.5) * 0.052;
        const contact = shade(u, y + 0.001, 0.488, spacing * 1.35, 0.248, g);
        contact.updateWorldMatrix(true, false);
        contact.removeFromParent();
        stock.add(p, m, 0, contact);
      }
    }
  }
}

function wrapTools({ mesh, paint }) {
  const printed = (map) => new T.MeshStandardMaterial({ map, roughness: 0.48 });
  function wrapper(name, ink, brand, subtitle, bg, fruit = false) {
    return printed(
      paint(512, 320, (c, w, h) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        c.fillStyle = ink;
        c.fillRect(0, 0, w, 10);
        c.fillRect(0, 268, w, 52);
        c.fillStyle = "#d6a64d";
        c.fillRect(0, 17, w, 3);
        c.fillRect(0, 258, w, 3);
        if (fruit)
          for (const x of [30, 482]) {
            c.fillStyle = "#fff6d2";
            c.beginPath();
            c.arc(x, 153, 67, 0, 7);
            c.fill();
            for (let i = 0; i < 9; i++) {
              c.fillStyle = i % 2 ? "#fc9215" : "#feb427";
              c.beginPath();
              c.moveTo(x, 153);
              c.arc(x, 153, 60, i * 0.698 + 0.04, (i + 1) * 0.698 - 0.04);
              c.fill();
            }
            c.fillStyle = "#4a8637";
            c.beginPath();
            c.ellipse(x, 76, 15, 37, x > 256 ? -1 : 1, 0, 7);
            c.fill();
          }
        c.textAlign = "center";
        c.fillStyle = ink;
        c.font = "italic bold 50px Georgia";
        c.fillText(brand, 256, 85, 354);
        c.font = "italic 800 99px Race";
        c.fillText(name.toUpperCase(), 256, 193, fruit ? 302 : 424);
        c.font = "800 22px DM";
        c.fillText("H O L Y   F O O D S", 256, 237);
        c.font = "bold 26px DM";
        c.fillStyle = "#fffbed";
        c.fillText(subtitle, 256, 302, 443);
      }),
    );
  }
  const wrap = (m, r, b, h, mat, y = 0) =>
    mesh(
      new T.CylinderGeometry(r, b, h, 28, 1, true, -1.27, 2.54),
      mat,
      0,
      y,
      0,
      m,
    );
  return { wrap, wrapper };
}

export function greekYogurt(m, { mesh, paint, cyl, oval }) {
  const { wrap, wrapper } = wrapTools({ mesh, paint });
  const ceramic = new T.MeshStandardMaterial({
    color: 0xfffcf4,
    roughness: 0.34,
  });
  const foil = new T.MeshStandardMaterial({
    color: 0x205683,
    roughness: 0.24,
    metalness: 0.32,
  });
  const printed = (map) => new T.MeshStandardMaterial({ map, roughness: 0.48 });
  cyl(0, -0.003, 0, 0.085, 0.149, ceramic, m, 0.067);
  wrap(
    m,
    0.084,
    0.069,
    0.126,
    wrapper(
      "Greek yogurt",
      "#104e83",
      "Clover Hill",
      "PLAIN   •   WHOLE MILK",
      "#faf6e9",
    ),
    -0.003,
  );
  cyl(0, 0.07, 0, 0.09, 0.015, foil, m);
  cyl(0, 0.079, 0, 0.084, 0.004, ceramic, m);
  cyl(0, 0.082, 0, 0.079, 0.003, foil, m);
  const lid = printed(
    paint(256, 256, (c, w, h) => {
      c.fillStyle = "#174a79";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#f5db88";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(128, 128, 117, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#fff6e3";
      c.textAlign = "center";
      c.font = "italic bold 27px Georgia";
      c.fillText("Clover Hill", 128, 78);
      c.font = "italic 800 45px Race";
      c.fillText("GREEK", 128, 131);
      c.fillText("YOGURT", 128, 177);
      c.font = "800 16px DM";
      c.fillText("PLAIN", 128, 208);
    }),
  );
  mesh(new T.CircleGeometry(0.078, 32), lid, 0, 0.084, 0, m).rotation.x =
    -Math.PI / 2;
  oval(0.066, 0.081, 0.055, 0.014, 0.001, 0.012, foil, m);
  // Centre on the same pivot as other dairy packs.
  for (const child of m.children) child.position.y -= 0.00325;
}
