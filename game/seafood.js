import * as T from "three";
import { money } from "./market-data.js";
export function seafood({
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
}) {
  const w = s.width;
  stock.block.push(box(0, 0.437, 0, w, 0.874, 0.82, 0x13424b, g, 0.032));
  shade(0, 0.005, 0, w * 1.35, 1.52, g);
  const frost = new T.MeshStandardMaterial({
    roughness: 0.27,
    color: 0xdfedf4,
  });
  box(0, 0.881, 0, w, 0.065, 0.824, brushed, g, 0.014);
  box(0, 0.935, 0, w - 0.048, 0.069, 0.76, frost, g, 0.019);
  for (const sign of [-1, 1]) {
    box(0, 0.956, 0.407 * sign, w, 0.113, 0.038, brushed, g, 0.01);
    box((w / 2 - 0.012) * sign, 0.955, 0, 0.03, 0.114, 0.83, brushed, g);
    panel(
      (w / 2 + 0.002) * sign,
      0.567,
      0,
      0.756,
      0.32,
      "#13424b",
      [
        ["SEAFOOD", 0.35, 0.27, "bold"],
        ["ON ICE", 0.71, 0.14, "700", "#a9d8db"],
      ],
      g,
    ).rotation.y = (sign * Math.PI) / 2;
    box(0, 0.244, sign * 0.413, w, 0.024, 0.013, metal, g);
  }
  const ice = [0xd8f2f6, 0xc0e1e9, 0xf2f9fa, 0xb3d1db].map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.22 }),
  );
  const chip = new T.DodecahedronGeometry(0.026);
  for (let i = 0; i < 1650; i++) {
    const c = mesh(
      chip,
      ice[i % 4],
      (rng() - 0.5) * (w - 0.07),
      0.963 + rng() * 0.012,
      (rng() - 0.5) * 0.732,
      g,
    );
    c.scale.set(0.55 + rng() * 0.81, 0.38 + rng() * 0.37, 0.6 + rng() * 0.95);
    c.rotation.set(rng(), rng() * 4, rng());
    // Limit vertical ice extent so even the longest shard stays below the pad.
    c.updateMatrix();
    const m = c.matrix.elements;
    c.position.y = Math.min(
      c.position.y,
      0.999 - 0.026 * Math.hypot(m[1], m[5], m[9]),
    );
  }
  // All components belong to the same selectable unit, including wrap and sticker.
  const tray = new T.Group();
  const graphite = new T.MeshStandardMaterial({
    color: 0x18272c,
    roughness: 0.37,
  });
  box(0, -0.031, 0, 0.187, 0.014, 0.283, graphite, tray, 0.006);
  const lip = new T.Shape();
  lip.moveTo(-0.078, -0.161);
  lip.lineTo(0.078, -0.161);
  lip.quadraticCurveTo(0.109, -0.161, 0.109, -0.13);
  lip.lineTo(0.109, 0.13);
  lip.quadraticCurveTo(0.109, 0.161, 0.078, 0.161);
  lip.lineTo(-0.078, 0.161);
  lip.quadraticCurveTo(-0.109, 0.161, -0.109, 0.13);
  lip.lineTo(-0.109, -0.13);
  lip.quadraticCurveTo(-0.109, -0.161, -0.078, -0.161);
  // Loft the flared tray wall, rolled rim and inner lip around the pad.
  const edge = lip.getPoints(6);
  edge.pop();
  const wall = new T.BufferGeometry(),
    verts = [],
    indices = [];
  const rings = [
    [0.84, -0.038],
    [0.88, -0.036],
    [0.974, 0.017],
    [1, 0.02],
    [1, 0.024],
    [0.984, 0.026],
    [0.94, 0.026],
    [0.926, 0.023],
    [0.84, -0.022],
    [0.81, -0.025],
  ];
  rings.forEach(([scale, y], r) => {
    edge.forEach(({ x, y: z }, i) => {
      verts.push(x * scale, y, -z * scale);
      if (!r) return;
      const a = i + (r - 1) * edge.length,
        b = ((i + 1) % edge.length) + (r - 1) * edge.length;
      indices.push(a, b, a + edge.length, b, b + edge.length, a + edge.length);
    });
  });
  wall.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  wall.setIndex(indices);
  wall.computeVertexNormals();
  mesh(wall, graphite, 0, 0, 0, tray);
  box(0, -0.024, 0, 0.158, 0.005, 0.248, 0xeee9dc, tray, 0.002);
  const filmMap = paint(512, 768, (c) => {
    const sheen = c.createLinearGradient(0, 0, 512, 768);
    for (const [stop, alpha] of [
      [0, 0.21],
      [0.1, 0.04],
      [0.37, 0.025],
      [0.399, 0.13],
      [0.402, 0.27],
      [0.416, 0.09],
      [0.43, 0.2],
      [0.445, 0.04],
      [0.76, 0.02],
      [0.9, 0.12],
      [1, 0.03],
    ])
      sheen.addColorStop(stop, "rgba(239,250,255," + alpha + ")");
    c.fillStyle = sheen;
    c.fillRect(0, 0, 512, 768);
    for (const x of [0, 512])
      for (const y of [0, 768]) {
        c.save();
        c.translate(x, y);
        c.scale(x ? -1 : 1, y ? -1 : 1);
        for (let j = 0; j < 11; j++) {
          c.strokeStyle = j % 3 ? "#ffffff51" : "#c6ebff32";
          c.lineWidth = 0.6 + rng() * 2;
          c.beginPath();
          c.moveTo(6 + rng() * 52, 6 + rng() * 58);
          c.lineTo(20 + rng() * 75, 30 + rng() * 68);
          c.stroke();
        }
        c.restore();
      }
  });
  const film = new T.MeshStandardMaterial({
    map: filmMap,
    roughness: 0.115,
    transparent: true,
    depthWrite: false,
  });
  const wrap = new T.ShapeGeometry(lip, 6);
  const { position, uv } = wrap.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 0.218, 0.5 + position.getY(i) / 0.322);
  mesh(wrap, film, 0, 0.0265, 0, tray).rotation.x = -Math.PI / 2;
  const labelShape = new T.PlaneGeometry(0.104, 0.069);
  for (const p of s.products) {
    for (const sign of [-1, 1]) {
      panel(
        p.u,
        0.784,
        0.433 * sign,
        w / 3 - 0.055,
        0.184,
        "#12353b",
        [
          [p.name, 0.32, 0.334, "bold"],
          [money(p.cents), 0.744, 0.258, "800", "#f9dc88"],
        ],
        g,
      ).rotation.y = sign < 0 ? Math.PI : 0;
    }
    const pack = tray.clone();
    const label = paint(600, 400, (c) => {
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 600, 400);
      c.fillStyle = ["#ba4a29", "#186c92", "#14735a"][p.i];
      c.fillRect(0, 0, 600, 78);
      c.fillStyle = "#fff";
      c.font = "bold 44px Arial";
      c.fillText("HOLY FOODS", 20, 53);
      c.font = "bold 29px Arial";
      c.fillText("SEAFOOD", 435, 51);
      c.fillStyle = "#132a31";
      c.font = "900 64px Arial";
      c.fillText(
        ["Salmon fillet", "Cod fillet", "Rainbow trout"][p.i],
        18,
        147,
      );
      c.font = "bold 29px Arial";
      c.fillText(
        p.i === 2 ? "NET WT 12 OZ (340 g)" : "NET WT 8 OZ (227 g)",
        20,
        203,
      );
      c.fillRect(20, 224, 560, 3);
      c.fillText("KEEP REFRIGERATED", 20, 269);
      for (let x = 22; x < 320;) {
        const w = 2 + Math.floor(rng() * 6);
        c.fillRect(x, 285, w, 88);
        x += w + 2 + Math.floor(rng() * 5);
      }
      c.fillText("TOTAL", 350, 269);
      c.font = "900 66px Arial";
      c.fillText(money(p.cents), 343, 353);
    });
    label.anisotropy = 4;
    mesh(
      labelShape,
      new T.MeshStandardMaterial({ map: label, roughness: 0.52 }),
      0.037,
      0.027,
      0.101,
      pack,
    ).rotation.x = -Math.PI / 2;
    if (p.i < 2) {
      const salmon = p.i === 0;
      const map = paint(512, 512, (c) => {
        c.fillStyle = salmon ? "#ee714c" : "#f5e6d7";
        c.fillRect(0, 0, 512, 512);
        for (let j = -4; j < 20; j++) {
          c.strokeStyle = salmon ? "#ffd1a6cc" : "#dbc8ba";
          c.lineWidth = 3 + rng() * 6;
          c.beginPath();
          for (let i = 0; i <= 512; i += 3)
            c.lineTo(
              i,
              33 * j +
                Math.abs(i - 184) * 0.31 +
                12 * Math.sin(i * 0.027 + j * 0.5),
            );
          c.stroke();
        }
        for (let i = 0; i < 33000; i++) {
          c.fillStyle = i % 3 ? "#84330a12" : "#ffffff34";
          c.fillRect(rng() * 512, rng() * 512, 2, 2);
        }
      });
      const fillet = new T.MeshStandardMaterial({ map, roughness: 0.27 });
      const profile = new T.Shape();
      profile.moveTo(-0.081, -0.123);
      profile.bezierCurveTo(-0.121, -0.046, -0.074, 0.136, -0.027, 0.149);
      profile.bezierCurveTo(0.032, 0.169, 0.103, 0.08, 0.096, -0.034);
      profile.lineTo(0.079, -0.133);
      profile.quadraticCurveTo(-0.021, -0.11, -0.081, -0.123);
      const cut = new T.ExtrudeGeometry(profile, {
        depth: 0.038,
        bevelSegments: 3,
        bevelSize: 0.004,
        bevelThickness: 0.006,
      });
      const { position, uv } = cut.attributes;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, 0.5 + position.getX(i) * 4.6, 0.47 + position.getY(i) * 3);
        position.setZ(i, position.getZ(i) * (1 - position.getX(i) * 3.65));
      }
      cut.computeVertexNormals();
      const portion = mesh(cut, fillet, 0, -0.017, 0.005, pack);
      portion.scale.set(0.79, 0.82, 0.68);
      portion.rotation.x = -Math.PI / 2;
    } else {
      // The visible flank faces up. Cross-sections taper from snout to tail.
      const scales = paint(256, 768, (c) => {
        const grad = c.createLinearGradient(0, 0, 256, 0);
        for (const [stop, color] of [
          [0, "#293e3d"],
          [0.25, "#63766a"],
          [0.45, "#a4ae9a"],
          [0.56, "#c18686"],
          [0.7, "#c5c6b7"],
          [1, "#fff8e4"],
        ])
          grad.addColorStop(stop, color);
        c.fillStyle = grad;
        c.fillRect(0, 0, 256, 768);
        for (let i = 0; i < 13000; i++) {
          c.fillStyle = i % 2 ? "#ecf5f841" : "#25363f20";
          c.fillRect(rng() * 256, rng() * 768, 4, 3);
        }
        for (let i = 0; i < 480; i++) {
          c.fillStyle = "#172525bd";
          c.beginPath();
          c.arc(198 * rng(), 768 * rng(), 1 + 3 * rng(), 0, 7);
          c.fill();
        }
      });
      const skin = new T.MeshStandardMaterial({
        map: scales,
        roughness: 0.23,
        metalness: 0.16,
      });
      const profile = [
        [-143, 1, 1],
        [-137, 14, 9],
        [-118, 28, 16],
        [-87, 36, 21],
        [-46, 42, 23],
        [-8, 40, 22],
        [38, 31, 17],
        [72, 21, 12],
        [99, 12, 7],
        [112, 12, 5],
      ];
      const body = new T.BufferGeometry(),
        positions = [],
        tex = [],
        faces = [],
        count = 32;
      profile.forEach(([z, w, h], j) => {
        for (let i = 0; i < count; i++) {
          const a = (2 * Math.PI * i) / count;
          positions.push(
            (w * Math.cos(a) - 6) / 1000,
            (h * Math.sin(a) - 1) / 1000,
            z / 1000,
          );
          tex.push((1 + Math.cos(a)) / 2, (112 - z) / 255);
          if (!j) continue;
          const a0 = (j - 1) * count + i,
            b = (j - 1) * count + ((i + 1) % count);
          faces.push(a0, b, a0 + count, b, b + count, a0 + count);
        }
      });
      body.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      body.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
      body.setIndex(faces);
      body.computeVertexNormals();
      mesh(body, skin, 0, 0, 0, pack);
      const fin = new T.MeshStandardMaterial({
        color: 0x64695e,
        roughness: 0.32,
        side: T.DoubleSide,
      });
      for (const path of [
        [
          [-17, 94],
          [-40, 142],
          [-19, 136],
          [8, 145],
          [5, 106],
        ],
        [
          [-42, -38],
          [-66, 0],
          [-45, -6],
          [-41, 14],
        ],
        [
          [12, 63],
          [22, 92],
          [4, 83],
        ],
      ]) {
        const shape = new T.Shape(
          path.map(([x, z]) => new T.Vector2(x / 1000, -z / 1000)),
        );
        mesh(new T.ShapeGeometry(shape), fin, 0, -0.006, 0, pack).rotation.x =
          -Math.PI / 2;
      }
      oval(-0.018, 0.014, -0.119, 0.008, 0.003, 0.008, 0xdebd74, pack);
      oval(-0.018, 0.016, -0.119, 0.005, 0.003, 0.005, 0x101823, pack);
      oval(-0.02, 0.019, -0.12, 0.0015, 0.001, 0.0015, 0xffffff, pack);
      oval(0.012, 0.018, -0.069, 0.009, 0.003, 0.023, fin, pack).rotation.y =
        0.34;
      const gill = new T.CatmullRomCurve3(
        [
          [-0.028, 0.013, -0.092],
          [-0.008, 0.02, -0.082],
          [0.008, 0.018, -0.085],
          [0.021, 0.011, -0.095],
        ].map((v) => new T.Vector3(...v)),
      );
      mesh(new T.TubeGeometry(gill, 12, 0.0013, 6, false), fin, 0, 0, 0, pack);
    }
    for (let i = -1; i < 2; i++)
      for (const d of [-1, 1]) {
        const piece = pack.clone();
        g.add(piece);
        piece.position.set(p.u + i * 0.243, 1.022, d * 0.179);
        piece.rotation.y = (d < 0 ? Math.PI : 0) + 0.028 * rng() - 0.014;
        stock.add(p, piece);
      }
    for (const dir of [-1, 1]) {
      if (p.i > 0 && dir < 0) continue;
      const x = p.u + dir * (Math.abs(p.u + dir * 0.4) > 1 ? 0.382 : 0.4);
      box(x, 0.989, 0, 0.016, 0.045, 0.749, brushed, g);
      for (let k = 0; k < 8; k++)
        oval(
          x,
          1.012,
          (k - 3.5) * 0.081,
          0.018,
          0.017,
          0.033,
          k % 2 ? 0x467039 : 0x68852c,
          g,
        ).rotation.y = 0.51 * k;
      for (const z of [-0.205, 0.184]) {
        cyl(x, 1.027, z, 0.029, 0.016, 0xe8a521, g);
        cyl(x, 1.036, z, 0.026, 0.004, 0xfff8d7, g);
        cyl(x, 1.038, z, 0.023, 0.002, 0xffd351, g);
        for (let i = 0; i < 4; i++)
          box(x, 1.039, z, 0.001, 0.001, 0.047, 0xfffae9, g).rotation.y =
            (i * Math.PI) / 4;
      }
    }
  }
}
