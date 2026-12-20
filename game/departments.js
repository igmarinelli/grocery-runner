import * as T from "three";
import { money } from "./market-data.js";

const tau = Math.PI * 2;
const flavor = {
  Turkey: ["#eac8a7", "#834629", "#fff2d6", "Herb roasted"],
  Ham: ["#e98588", "#ad5742", "#ffd7b6", "Maple smoked"],
  Salami: ["#aa3837", "#562424", "#ffdfc5", "Genoa style"],
  "Swiss cheese": ["#f3d171", "#af6327", "#b37325", "Cave aged"],
};

// Contoured, tapered dough with overlapping ridges of laminated pastry.
function crescent() {
  const pos = [],
    uv = [],
    faces = [],
    N = 64,
    M = 20;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1;
    const r =
      (0.044 * (1 - t * t) + 0.002) *
      (1 + 0.07 * Math.sin(29 * t) + 0.014 * Math.cos(160 * t));
    for (let j = 0; j <= M; j++) {
      const a = (tau * j) / M;
      const d = r * Math.sin(a);
      pos.push(
        0.113 * t - d * t * 0.58,
        0.039 + r * Math.cos(a) - t * t * 0.031,
        0.104 * t * t - 0.041 + d,
      );
      uv.push(i / N, j / M);
      const n = i * (M + 1) + j;
      if (i * j) faces.push(n - M - 2, n - M - 1, n, n - M - 2, n, n - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

export function department({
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
  const pastry = s.kind === "pastry",
    deli = s.kind === "deli";
  const accent = pastry ? "#523728" : deli ? "#722b23" : "#164b42";
  const w = s.width,
    span = w / s.products.length;
  const frame = pastry ? lumber[2] : brushed;
  const liner = pastry ? lumber[5] : 0x233434;
  const film = new T.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.105,
    depthWrite: false,
    roughness: 0.19,
  });
  function texture(fill, roughness = 0.55) {
    const map = paint(256, 256, (c) => {
      fill(c);
      for (let i = 0; i < 3700; i++) {
        c.fillStyle = i % 2 ? "#64321828" : "#fff7dd3e";
        c.fillRect(rng() * 256, rng() * 256, rng() * 2.2 + 1, 1 + rng());
      }
    });
    return new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.0013,
      roughness,
    });
  }
  function dough(color, folds = false) {
    return texture((c) => {
      const grad = c.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, color);
      grad.addColorStop(0.52, "#f7bc65");
      grad.addColorStop(1, color);
      c.fillStyle = grad;
      c.fillRect(0, 0, 256, 256);
      if (folds) {
        for (let i = 0; i < 256; i++) {
          const wave = Math.sin((i / 128 - 1) * 29);
          c.fillStyle =
            wave > 0
              ? "rgba(255,209,111," + wave * 0.21 + ")"
              : "rgba(91,29,6," + -wave * 0.47 + ")";
          c.fillRect(i, 0, 1, 256);
        }
      }
      for (let i = 0; i < 150; i++) {
        c.strokeStyle = i % 3 ? "#76290328" : "#ffdea43e";
        c.lineWidth = rng() * 3;
        c.beginPath();
        const x = rng() * 256,
          y = rng() * 256;
        c.moveTo(x, y);
        if (folds)
          c.bezierCurveTo(x - 3, y + 65, x + 4, y + 91, x - 8, y + 156);
        else c.lineTo(x + rng() * 8 - 4, y + rng() * 11 - 5);
        c.stroke();
      }
    });
  }
  function linerPaper() {
    return texture((c) => {
      const tint = c.createRadialGradient(128, 128, 45, 128, 128, 139);
      tint.addColorStop(0, "#895333");
      tint.addColorStop(0.58, "#ba966e");
      tint.addColorStop(1, "#e8d2ae");
      c.fillStyle = tint;
      c.fillRect(0, 0, 256, 256);
    }, 0.83);
  }
  function slices(item, p) {
    const [base, rind, fat] = flavor[p.name];
    const swiss = p.name === "Swiss cheese",
      salami = p.name === "Salami";
    const surface = texture((c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < (swiss ? 10 : salami ? 220 : 350); i++) {
        const x = rng() * 256,
          y = rng() * 256,
          r = swiss ? 9 + rng() * 12 : salami ? rng() * 8 : 1 + rng() * 2;
        c.fillStyle = swiss ? fat + "97" : fat + (salami ? "da" : "55");
        c.beginPath();
        c.ellipse(x, y, r, 0.74 * r, rng() * tau, 0, tau);
        c.fill();
        if (swiss) {
          c.fillStyle = "#ebb242";
          c.beginPath();
          c.arc(x, y + 3, r * 0.72, 0, tau);
          c.fill();
        }
      }
    }, 0.35);
    box(0, 0.01, 0, 0.252, 0.02, 0.217, linerPaper(), item, 0.009);
    for (let i = 0; i < 6; i++) {
      const stack = group(
        ((i % 2) - 0.5) * 0.081,
        0.022 + i * 0.008,
        (Math.floor(i * 0.5) - 1) * 0.042,
        item,
      );
      stack.rotation.y = i * 0.09 - 0.2;
      if (swiss) box(0, 0, 0, 0.138, 0.011, 0.106, surface, stack, 0.004);
      else {
        cyl(0, 0, 0, 0.069, 0.012, parseInt(rind.slice(1), 16), stack);
        cyl(0, 0.006, 0, 0.066, 0.0025, surface, stack);
      }
    }
    box(0, 0.041, 0, 0.258, 0.081, 0.224, film, item, 0.012);
    const label = panel(
      -0.064,
      0.083,
      0.045,
      0.112,
      0.088,
      accent,
      [
        ["HOLY FOODS", 0.21, 0.105, "800", "#f7dfb3"],
        [p.name, 0.5, 0.195, "bold"],
        ["DELI   /   8 OZ", 0.81, 0.102],
      ],
      item,
    );
    label.rotation.x = -Math.PI / 2;
  }
  function ready(item, p) {
    if (p.name === "Salad" || p.name === "Hummus") {
      const salad = p.name === "Salad";
      cyl(0, 0.036, 0, 0.109, 0.072, 0xb8895b, item, 0.086);
      cyl(0, 0.073, 0, 0.113, 0.009, 0xffe6c6, item);
      cyl(0, 0.079, 0, 0.105, 0.009, salad ? 0x52712b : 0xe9c383, item);
      if (salad) {
        for (let i = 0; i < 32; i++) {
          const a = i * 2.39,
            r = 0.084 * Math.sqrt(i / 32);
          const x = r * Math.cos(a),
            z = r * Math.sin(a);
          oval(
            x,
            0.091,
            z,
            0.026,
            0.008,
            0.015,
            [0x658829, 0x3d6123, 0x99b948][i % 3],
            item,
          ).rotation.set(0.2, a, 0.42);
          if (i % 5 === 0)
            oval(x, 0.101, z, 0.017, 0.017, 0.017, 0xd63116, item);
          if (i % 4 === 0)
            box(
              x + 0.009,
              0.103,
              z,
              0.017,
              0.016,
              0.018,
              0xf4e1b4,
              item,
            ).rotation.y = a;
        }
      } else {
        for (let i = 0; i < 4; i++)
          mesh(
            new T.TorusGeometry(0.026 + i * 0.019, 0.004, 6, 30),
            0xf0cd91,
            0,
            0.084,
            0,
            item,
          ).rotation.x = -Math.PI / 2;
        for (let i = 0; i < 24; i++) {
          const a = i * 2.39,
            r = 0.015 + rng() * 0.048;
          oval(
            r * Math.cos(a),
            0.089,
            r * Math.sin(a),
            0.005,
            0.004,
            0.004,
            i % 3 ? 0xaa3e18 : 0x5d7826,
            item,
          );
        }
      }
      cyl(0, 0.093, 0, 0.111, salad ? 0.05 : 0.027, film, item);
    } else {
      box(0, 0.009, 0, 0.277, 0.018, 0.219, 0x252928, item, 0.008);
      if (p.name === "Sandwich") {
        const bread = texture((c) => {
          c.fillStyle = "#a45223";
          c.fillRect(0, 0, 256, 256);
          c.fillStyle = "#e1ae6d";
          c.fillRect(10, 9, 236, 238);
          c.strokeStyle = "#89421a";
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(256, 256);
          c.stroke();
          for (let i = 0; i < 122; i++) {
            c.fillStyle = i % 2 ? "#92572256" : "#f2dfaf96";
            c.beginPath();
            c.ellipse(
              14 + rng() * 228,
              14 + rng() * 228,
              2,
              4,
              rng() * tau,
              0,
              tau,
            );
            c.fill();
          }
        });
        for (const [j, color] of [
          bread,
          0x447731,
          0xe68c80,
          0xe8a623,
          0xca402a,
          0x658633,
          bread,
        ].entries()) {
          const h = j === 0 || j === 6 ? 0.026 : 0.01;
          const y = j === 0 ? 0.031 : j === 6 ? 0.107 : 0.041 + j * 0.009;
          const slice = box(0, y, 0, 0.23, h, 0.168, color, item, 0.008);
          slice.rotation.y = ((j % 3) - 1) * 0.057;
        }
        for (const side of [-1, 1])
          oval(side * 0.07, 0.078, 0.078, 0.05, 0.007, 0.022, 0x79a73c, item);
      } else {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 2; j++) {
            const x = (i - 1) * 0.083,
              z = (j - 0.5) * 0.085;
            cyl(x, 0.049, z, 0.038, 0.06, 0x142322, item);
            cyl(x, 0.08, z, 0.035, 0.005, 0xfdf4df, item);
            cyl(x, 0.084, z, 0.02, 0.005, 0xec7d44, item);
            box(x + 0.009, 0.087, z, 0.014, 0.006, 0.02, 0x93af4a, item);
          }
      }
      box(0, 0.073, 0, 0.28, 0.112, 0.222, film, item, 0.009);
    }
  }
  function bake(item, p) {
    // Paper liners catch the cursor even through the hole in a bagel.
    box(0, 0.002, 0, 0.218, 0.004, 0.177, linerPaper(), item, 0.002);
    if (p.name === "Croissant") {
      mesh(crescent(), dough("#a6470e", true), 0, 0.005, 0, item);
    } else if (p.name === "Bagel") {
      mesh(
        new T.TorusGeometry(0.064, 0.032, 18, 40),
        dough("#a24d14"),
        0,
        0.036,
        0,
        item,
      ).rotation.x = Math.PI / 2;
      for (let i = 0; i < 38; i++) {
        const a = i * 2.39,
          b = rng() * 1.8 - 0.9,
          r = 0.064 + Math.sin(b) * 0.032;
        oval(
          r * Math.cos(a),
          0.036 + 0.032 * Math.cos(b),
          r * Math.sin(a),
          0.005,
          0.002,
          0.0025,
          i % 5 ? 0xffdfa1 : 0x563220,
          item,
        ).rotation.y = rng() * tau;
      }
    } else if (p.name === "Muffin") {
      cyl(0, 0.043, 0, 0.072, 0.077, 0x82421f, item, 0.055);
      for (let i = 0; i < 26; i++) {
        const a = (i * tau) / 26;
        oval(
          0.063 * Math.sin(a),
          0.046,
          0.063 * Math.cos(a),
          0.004,
          0.04,
          0.004,
          0xaa6c43,
          item,
        ).rotation.set(0.21, a, 0, "YXZ");
      }
      oval(0, 0.091, 0, 0.084, 0.049, 0.081, dough("#b75a1d"), item);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.39,
          r = 0.07 * Math.sqrt(i / 12);
        oval(
          r * Math.cos(a),
          0.091 + 0.047 * Math.sqrt(1 - (r / 0.08) ** 2),
          r * Math.sin(a),
          0.011,
          0.008,
          0.011,
          0x352333,
          item,
        );
      }
    } else {
      const crust = dough("#d1813f");
      for (let i = 0; i < 2; i++)
        oval(0.017 * i, 0.022 + 0.026 * i, 0, 0.086, 0.02, 0.084, crust, item);
      for (let i = 0; i < 22; i++) {
        const a = i * 2.39,
          r = 0.075 * Math.sqrt(i / 22);
        oval(
          0.017 + r * Math.cos(a),
          0.048 + 0.019 * Math.sqrt(1 - (r / 0.085) ** 2),
          r * Math.sin(a),
          0.008,
          0.005,
          0.006,
          0x482519,
          item,
        ).rotation.y = a;
      }
    }
  }
  // Two inclined trays and a light rail give an unobstructed view of both rows.
  shade(0, 0.01, 0, w * 1.35, 1.8, g);
  stock.block.push(box(0, 0.374, 0, w, 0.748, 0.964, liner, g, 0.012));
  box(0, 0.104, 0.491, w, 0.061, 0.021, frame, g);
  box(0, 0.765, 0.038, w, 0.076, 1.074, frame, g, 0.016);
  box(0, 0.935, -0.17, w - 0.05, 0.273, 0.384, liner, g);
  box(0, 0.826, 0.304, w - 0.05, 0.055, 0.243, liner, g);
  box(0, 1.206, -0.406, w, 0.912, 0.085, liner, g, 0.016);
  box(0, 1.68, -0.277, w, 0.058, 0.364, frame, g, 0.009);
  box(0, 1.644, -0.114, w - 0.045, 0.014, 0.029, warm, g);
  for (const sign of [-1, 1])
    box(
      sign * (w / 2 - 0.022),
      1.185,
      -0.252,
      0.044,
      0.813,
      0.319,
      frame,
      g,
      0.006,
    );
  for (const p of s.products) {
    const prototype = new T.Group();
    if (deli) slices(prototype, p);
    else if (pastry) bake(prototype, p);
    else ready(prototype, p);
    // Recenter each product on its visual centre for shelf and basket aiming.
    const center = new T.Box3()
      .setFromObject(prototype, true)
      .getCenter(new T.Vector3());
    for (const child of prototype.children) child.position.sub(center);
    for (let j = 0; j < 7; j++)
      box(
        p.u + ((j - 3) * span) / 7,
        0.439,
        0.487,
        span / 7 - 0.005,
        0.61,
        0.038,
        lumber[(j + p.i) % 6],
        g,
        0.003,
      );
    box(p.u, 0.669, 0.52, span - 0.09, 0.212, 0.048, metal, g, 0.009);
    panel(
      p.u,
      0.669,
      0.545,
      span - 0.108,
      0.193,
      accent,
      [[p.name + "    " + money(p.cents), 0.5, 0.394, "bold"]],
      g,
    );
    panel(
      p.u,
      1.452,
      -0.355,
      span - 0.079,
      0.207,
      accent,
      [
        [p.name + "    " + money(p.cents), 0.375, 0.355, "bold"],
        [
          deli ? flavor[p.name][3] : pastry ? "BAKED TODAY" : "READY TO EAT",
          0.793,
          0.168,
          "800",
          "#ffe0a2",
        ],
      ],
      g,
    );
    const count = pastry ? 5 : 4;
    for (let row = 0; row < 2; row++) {
      const rack = group(p.u, row ? 1.163 : 0.899, row ? -0.079 : 0.352, g);
      rack.rotation.x = row ? 0.39 : 0.257;
      stock.block.push(
        box(0, -0.038, 0, span - 0.025, 0.074, 0.412, liner, rack, 0.009),
      );
      box(0, -0.009, 0.193, span - 0.025, 0.044, 0.023, frame, rack, 0.004);
      for (const sign of [-1, 1])
        box(
          sign * (span / 2 - 0.021),
          0.006,
          0,
          0.017,
          0.036,
          0.41,
          frame,
          rack,
          0.004,
        );
      for (let i = 0; i < count; i++) {
        const item = prototype.clone();
        const x = ((i - (count - 1) * 0.5) * (span - 0.06)) / count;
        item.position.set(x, center.y + 0.001, 0);
        const round = ["Hummus", "Salad", "Muffin", "Bagel", "Cookie"].includes(
          p.name,
        );
        item.rotation.y =
          (rng() - 0.5) * (round ? 0.22 : 0.06) +
          (round && i % 2 ? Math.PI : 0);
        rack.add(item);
        const shadow = shade(x, 0.001, 0, 0.228, 0.226, rack);
        stock.add(p, item, 0, shadow);
        shadow.removeFromParent();
      }
    }
  }
}
