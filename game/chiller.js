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
  stock,
  shade,
  rng,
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
  const lamp = new T.MeshBasicMaterial({ color: 0xc8f3ff });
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
  const ceramic = finish(0xfffcf4, 0.34);
  const foil = finish(0x205683, 0.24, { metalness: 0.32 });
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
  function yogurt(m) {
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
    return [0.078, 6, 0.194];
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
  // Four bays of punched sheet metal. Bake the cool falloff of the LEDs
  // into the rear wall so we don't add real-time lights to every product.
  const back = new T.MeshBasicMaterial({
    map: paint(1024, 512, (c, width, height) => {
      for (let row = 0; row < 4; row++) {
        const y = row * 128;
        const light = c.createLinearGradient(0, y, 0, y + 128);
        light.addColorStop(0, "#e0f9ff");
        light.addColorStop(0.23, "#badbe8");
        light.addColorStop(1, "#668596");
        c.fillStyle = light;
        c.fillRect(0, y, width, height / 4);
        for (let x = 0; x < width; x += 256) {
          c.fillStyle = "#324e60";
          c.fillRect(x, y, 4, 128);
          for (let i = 12; i < 250; i += 9) {
            for (let j = 5; j < 126; j += 8) {
              c.fillStyle = "#ecffff90";
              c.fillRect(x + i, y + j + 2, 4, 2);
              c.fillStyle = "#253746b0";
              c.fillRect(x + i, y + j, 4, 2);
            }
          }
        }
      }
    }),
  });
  const enamel = new T.MeshLambertMaterial({ color: 0xb7d2de });
  const stainless = new T.MeshBasicMaterial({
    map: paint(512, 128, (c, width, height) => {
      const finish = c.createLinearGradient(0, 0, 0, height);
      for (const [t, color] of [
        [0, "#84979f"], [.13, "#e1eaec"], [.4, "#c8d6dd"],
        [.85, "#91a3af"], [1, "#687e89"],
      ]) finish.addColorStop(t, color);
      c.fillStyle = finish;
      c.fillRect(0, 0, width, height);
      for (let y = 0; y < height; y++) {
        c.fillStyle = y % 3 ? "#253f510c" : "#ffffff20";
        c.fillRect(0, y, width, 1);
      }
    }),
  });
  const display = new T.MeshBasicMaterial({
    map: paint(512, 136, (c, width, height) => {
      c.fillStyle = "#0b1c28";
      c.fillRect(0, 0, width, height);
      c.lineWidth = 6;
      c.strokeStyle = "#84efff";
      c.save();
      c.translate(74, 68);
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(0, 0); c.lineTo(0, 47);
        c.moveTo(-14, 37); c.lineTo(0, 24); c.lineTo(14, 37);
        c.stroke();
      }
      c.restore();
      c.fillStyle = "#a3f7ff";
      c.font = "bold 112px monospace";
      c.textBaseline = "middle";
      c.fillText("37°F", 154, 76);
      c.fillStyle = "#99fda6";
      c.beginPath();
      c.arc(468, 68, 9, 0, 2 * Math.PI);
      c.fill();
    }),
  });

  // Fit the insulated sides between the plinth and the air curtain.
  const innerWidth = w - 0.088;
  box(0, 1.145, -0.427, innerWidth, 1.708, 0.143, trim, g);
  box(0, 1.15, -0.344, innerWidth, 1.68, 0.027, back, g);
  box(0, 0.147, 0.05, w, 0.295, 1.06, trim, g, 0.02);
  box(0, 0.16, 0.583, w - 0.08, 0.218, 0.034, enamel, g, 0.006);
  for (let bayIndex = 0; bayIndex < 4; bayIndex++) {
    const x = (bayIndex - 1.5) * w / 4;
    box(x, .155, .603, w / 4 - .114, .144, .012, trim, g);
    for (let i = -2; i <= 2; i++)
      box(x, .155 + i * .026, .613, w / 4 - .12, .012, .018, stainless, g);
  }
  box(0, .275, .618, w - .036, .048, .058, trim, g, .012);
  box(0, 2.105, 0.078, w, 0.222, 1.135, stainless, g, 0.014);
  box(0, 2.022, .648, w - .018, .046, .022, trim, g);
  box(0, 2.006, .662, w - .096, .014, .012, lamp, g);
  box(0, 1.981, .48, innerWidth, .02, .24, trim, g);
  box(0, 1.967, .525, w - .105, .014, .082, lamp, g);
  box(0, 2.12, .661, .51, .157, .044, trim, g, .013);
  mesh(new T.PlaneGeometry(.465,.124), display, 0, 2.12, .686, g);
  for (const sign of [-1, 1]) {
    const x = sign * (w / 2 - .022);
    box(x, 1.145, .039, .044, 1.707, 1.084, enamel, g, .004);
    box(x, 1.145, .602, .059, 1.7, .07, trim, g, .006);
    box(x, 1.145, .64, .022, 1.658, .009, lamp, g);
    // Inset side panels and rubber corner guards.
    box(x + sign * .026, 1.15, .043, .014, 1.53, .9, trim, g, .006);
    box(x + sign * .035, 1.15, .043, .012, 1.508, .88, enamel, g, .005);
    for (let i = 0; i < 3; i++)
      box(sign * (w / 4 + .135), 2.105 + i * .031, .649,
        w / 2 - .43, .013, .013, trim, g, .004);
  }
  const levels = [0.356, 0.774, 1.192, 1.61];
  for (const y of levels) {
    stock.block.push(
      box(0, y - .023, .095, innerWidth, .046, .967, enamel, g),
    );
    box(0, y - .043, .592, w - .11, .086, .041, trim, g);
    box(0, y - .088, .553, w - .13, .009, .083, lamp, g);
    box(0, y - .006, .616, w - .13, .01, .012, stainless, g);
    box(0, y - .081, .616, w - .13, .011, .011, lamp, g);
  }
  const makers = {
    Eggs: carton,
    "Greek yogurt": yogurt,
    Strawberries: berries,
    "Orange juice": bottle,
  };
  for (const p of s.products) {
    const pack = new T.Group();
    const [rise, count, spacing] = makers[p.name](pack);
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
        bay * 0.65,
        0.064,
        "#f6fcff",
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
