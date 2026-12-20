import * as T from "three";
import { money } from "./market-data.js";

export function specialty({
  s,
  g,
  group,
  box,
  cyl,
  mesh,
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
  const wine = s.kind === "wine",
    width = s.width,
    bay = width / s.products.length;
  const finish = (color, roughness, map = null) =>
    new T.MeshStandardMaterial({ color, roughness, map });
  const board = wine ? lumber[2] : brushed,
    trim = wine ? 0x421f23 : 0x183332;
  const lamp = wine ? warm : new T.MeshBasicMaterial({ color: 0xf7fbff });
  const levels = wine
    ? [0.289, 0.744, 1.199, 1.654]
    : [0.357, 0.77, 1.183, 1.596];
  const grille = finish(
    0xffffff,
    0.68,
    paint(512, 256, (c, w, h) => {
      c.fillStyle = wine ? "#492020" : "#374949";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#10171c";
      for (let i = 0; i < w; i += 8)
        for (let j = 0; j < h; j += 8) c.fillRect(i, j, 5, wine ? 7 : 4);
    }),
  );
  box(0, 0.122, 0.035, width, 0.244, 1.04, trim, g, 0.012);
  box(
    0,
    0.135,
    0.561,
    width - 0.12,
    0.105,
    0.018,
    wine ? lumber[3] : grille,
    g,
  );
  box(0, 0.059, 0.565, width - 0.023, 0.012, 0.017, metal, g);
  box(0, 1.13, -0.39, width, 2.079, 0.099, board, g);
  box(0, 2.095, 0.075, width, 0.131, 1.044, board, g, 0.015);
  box(0, 2.05, 0.598, width, 0.019, 0.016, metal, g);
  box(0, 2.03, 0.453, width - 0.12, 0.012, 0.063, lamp, g);
  for (let i = 0; i <= s.products.length; i++) {
    const u = i * bay - width / 2;
    const edge = i === 0 || i === s.products.length;
    const x = edge ? u - Math.sign(u) * 0.021 : u;
    const w = edge ? 0.042 : 0.025;
    box(x, 1.13, 0.061, w, 1.88, 1.017, board, g);
    box(x, 1.13, 0.578, w, 1.88, 0.033, trim, g);
    box(x, 1.13, 0.596, 0.008, 1.866, 0.005, metal, g);
  }
  for (const y of levels) {
    stock.block.push(
      box(0, y - 0.022, 0.106, width - 0.084, 0.044, 0.92, board, g),
    );
    box(0, y - 0.049, 0.58, width, 0.098, 0.047, trim, g);
    box(0, y - 0.009, 0.606, width, 0.009, 0.006, metal, g);
    box(0, y - 0.101, 0.54, width - 0.105, 0.008, 0.052, lamp, g);
  }

  // Wrap a single print and glaze around each bottle. UVs follow height,
  // so the foil and glass highlights stay continuous across the shoulder.
  function bottle(p) {
    const [base, bright, paper, ink, winery, region] = [
      [
        "#1e151a",
        "#53303c",
        "#fff2d6",
        "#712438",
        "Madrone",
        "WILLAMETTE VALLEY",
      ],
      [
        "#151815",
        "#394437",
        "#411427",
        "#ffde9a",
        "Ridgefield",
        "COLUMBIA VALLEY",
      ],
      [
        "#41481d",
        "#969542",
        "#fcf6d2",
        "#385036",
        "Golden Acre",
        "SONOMA COAST",
      ],
    ][p.i];
    const map = paint(768, 768, (c, w, h) => {
      const glass = c.createLinearGradient(0, 0, w, 0);
      [
        [0, base],
        [0.27, bright],
        [0.36, base],
        [0.39, bright],
        [0.397, "#918e7c"],
        [0.404, bright],
        [0.46, base],
        [0.592, bright],
        [0.605, "#b2ae8b"],
        [0.609, bright],
        [0.73, base],
        [1, base],
      ].forEach(([f, color]) => glass.addColorStop(f, color));
      c.fillStyle = glass;
      c.fillRect(0, 0, w, h);
      const foil = c.createLinearGradient(0, 0, w, 0);
      [
        [0, "#382722"],
        [0.3, "#774325"],
        [0.42, "#ffe5a0"],
        [0.53, "#926439"],
        [0.6, "#d1a96a"],
        [0.76, "#4f2e21"],
        [1, "#382722"],
      ].forEach(([f, color]) => foil.addColorStop(f, color));
      c.fillStyle = foil;
      c.fillRect(0, 0, w, 142);
      c.fillStyle = ink;
      c.fillRect(0, 66, w, 48);
      c.fillStyle = paper;
      c.fillRect(0, 120, w, 4);
      c.fillRect(209, 390, 350, 291);
      c.strokeStyle = "#c19455";
      c.lineWidth = 4;
      c.strokeRect(220, 401, 328, 269);
      c.textAlign = "center";
      c.fillStyle = ink;
      c.font = "700 18px DM";
      c.fillText("2 0 2 2", 384, 431);
      c.font = "italic bold 51px Georgia";
      c.fillText(winery, 384, 491, 258);
      c.strokeStyle = ink;
      c.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.moveTo(251, 564);
        c.bezierCurveTo(359, 491 + i * 6, 376, 558 + i * 3, 518, 513 + i * 7);
        c.stroke();
      }
      c.font = "bold 34px Georgia";
      c.fillText(p.name.toUpperCase(), 384, 608, 260);
      c.font = "bold 17px DM";
      c.fillText(region, 384, 637);
      c.fillText("750 mL", 384, 658);
    });
    const shoulder =
      p.i === 1
        ? [
            [51, 217],
            [47, 228],
            [31, 239],
            [20, 249],
          ]
        : [
            [50, 209],
            [44, 232],
            [30, 254],
            [20, 270],
          ];
    const path = [
      [0, 0],
      [44, 0],
      [50, 4],
      [52, 12],
      [52, 197],
      ...shoulder,
      [18, 283],
      [18, 327],
      [20, 328],
      [20, 345],
      [16, 348],
      [0, 348],
    ];
    const shape = new T.LatheGeometry(
      path.map(([r, y]) => new T.Vector2(r / 1000, (y - 174) / 1000)),
      24,
      Math.PI,
    );
    const uv = shape.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setY(j, path[j % path.length][1] / 348);
    const model = new T.Group();
    mesh(shape, finish(0xffffff, 0.21, map), 0, 0, 0, model);
    return { model, rise: 0.174, count: 8, spacing: 0.136 };
  }

  function cheese(p) {
    const [curd, rind, ink, origin] = [
      [0xfff9dd, 0xfffcf0, "#174d42", "DOUBLE CREAM"],
      [0xffbf55, 0xb52120, "#962f24", "RED WAX"],
      [0xffe6a3, 0x68442d, "#323443", "LA MANCHA"],
      [0xffd77d, 0xc0862e, "#713520", "AGED 24 MONTHS"],
    ][p.i];
    const model = new T.Group(),
      round = p.i < 2;
    const grain = paint(256, 256, (c, w, h) => {
      c.fillStyle = "#fffdf5";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) {
        c.fillStyle = i % 2 ? "#8b561522" : "#ffffffdd";
        c.fillRect(rng() * w, rng() * h, 2, 2);
      }
    });
    const face = finish(curd, 0.47, grain),
      wax = finish(rind, 0.38, grain);
    const label = paint(384, 384, (c, w, h) => {
      c.fillStyle = "#fff3cd";
      c.fillRect(0, 0, w, h);
      for (const [r, color, stroke] of [
        [184, ink, 12],
        [168, "#c28a37", 6],
        [155, ink, 3],
      ]) {
        c.beginPath();
        c.arc(192, 192, r, 0, Math.PI * 2);
        c.strokeStyle = color;
        c.lineWidth = stroke;
        c.stroke();
      }
      c.textAlign = "center";
      c.fillStyle = ink;
      c.font = "italic bold 34px Georgia";
      c.fillText("Fieldstone", 192, 111);
      c.fillStyle = "#bf8d3f";
      c.fillRect(113, 131, 158, 4);
      c.font = "bold 32px Georgia";
      c.fillText("✦", 192, 73);
      c.fillStyle = ink;
      c.font = "bold 68px Georgia";
      c.fillText(p.name, 192, 208, 276);
      c.font = "bold 24px DM";
      c.fillText(origin, 192, 258, 230);
      c.font = "bold 19px DM";
      c.fillText("FARMSTEAD", 192, 301);
    });
    if (round) {
      const shape = new T.LatheGeometry(
        [
          [0, -0.061],
          [0.098, -0.061],
          [0.112, -0.057],
          [0.121, -0.046],
          [0.123, -0.034],
          [0.123, 0.034],
          [0.121, 0.046],
          [0.112, 0.057],
          [0.098, 0.061],
          [0, 0.061],
        ].map(([r, v]) => new T.Vector2(r, v)),
        28,
      );
      mesh(shape, wax, 0, 0, 0, model).rotation.x = Math.PI / 2;
      mesh(new T.CircleGeometry(0.098, 28), face, 0, 0, 0.0616, model);
    } else {
      const shape = new T.Shape();
      shape.moveTo(-0.122, -0.082);
      shape.lineTo(0.11, -0.082);
      shape.quadraticCurveTo(0.149, 0.003, 0.112, 0.12);
      shape.closePath();
      const cut = new T.ExtrudeGeometry(shape, {
        depth: 0.125,
        bevelSegments: 2,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        curveSegments: 5,
      });
      mesh(cut, face, 0, 0, -0.0625, model);
      const band = new T.Shape();
      band.moveTo(0.096, -0.085);
      band.quadraticCurveTo(0.139, 0.002, 0.1, 0.116);
      band.lineTo(0.116, 0.127);
      band.quadraticCurveTo(0.155, 0.002, 0.115, -0.085);
      band.closePath();
      mesh(
        new T.ExtrudeGeometry(band, {
          depth: 0.136,
          bevelEnabled: false,
          curveSegments: 6,
        }),
        wax,
        0,
        0,
        -0.068,
        model,
      );
    }
    mesh(
      new T.CircleGeometry(round ? 0.094 : 0.057, 32),
      finish(0xffffff, 0.48, label),
      round ? 0 : 0.048,
      round ? 0 : -0.021,
      round ? 0.062 : 0.0675,
      model,
    );
    return { model, rise: round ? 0.123 : 0.086, count: 4, spacing: 0.28 };
  }
  for (const p of s.products) {
    const { model, rise, count, spacing } = wine ? bottle(p) : cheese(p);
    const tag = panel(
      p.u,
      levels[0] - 0.054,
      0.606,
      bay * 0.62,
      0.073,
      "#fff5dc",
      [[p.name + "    " + money(p.cents), 0.51, 0.64, "800", "#272522"]],
      g,
    );
    const region = (
      wine
        ? ["OREGON", "WASHINGTON", "CALIFORNIA"]
        : ["FRANCE", "NETHERLANDS", "SPAIN", "ITALY"]
    )[p.i];
    panel(
      p.u,
      2.11,
      0.599,
      bay - 0.108,
      0.084,
      wine ? "#421f23" : "#193330",
      [[region, 0.49, 0.59, "800", "#ffebbc"]],
      g,
    );
    for (const y of levels) {
      if (y !== levels[0]) {
        const price = tag.clone();
        price.position.y = y - 0.054;
        g.add(price);
      }
      box(p.u, y + 0.169, -0.31, bay - 0.05, 0.34, 0.031, grille, g);
      for (let j = 0; j < count; j++) {
        const x = p.u + (j - (count - 1) / 2) * spacing,
          z = 0.44 + (rng() - 0.5) * 0.021;
        const unit = model.clone();
        g.add(unit);
        unit.position.set(x, y + rise, z);
        unit.rotation.y = (rng() - 0.5) * 0.14;
        if (!wine && p.i < 2) unit.rotation.z = (rng() - 0.5) * 0.19;
        const contact = shade(x, y + 0.001, z, spacing * 1.35, 0.258, g);
        contact.updateWorldMatrix(true, false);
        contact.removeFromParent();
        stock.add(p, unit, 0, contact);
      }
    }
  }
}
