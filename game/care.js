import * as T from "three";

// Draw at label resolution once per prototype. The dental boxes and kitchen
// rolls read along their long axis, even when the box is stood on end.
function print(paint, shape, foil = false) {
  const horizontal = shape === "paste",
    vertical = shape === "wrap";
  return paint(
    horizontal ? 1024 : vertical ? 256 : 512,
    vertical ? 1024 : horizontal ? 288 : 512,
    (c, w, h) => {
      const W = "#fffef8",
        blue = "#103365",
        green = "#0b5139",
        red = "#d62237";
      const fill = (color, x = 0, y = 0, a = 512, b = 512) => {
        c.fillStyle = color;
        c.fillRect(x, y, a, b);
      };
      function text(
        str,
        x,
        y,
        size,
        color = W,
        max = 472,
        font = "800 DM,sans-serif",
      ) {
        c.fillStyle = color;
        c.textAlign = "center";
        c.font = font.replace(" ", " " + size + "px ");
        c.fillText(str, x, y, max);
      }
      function oval(color, x, y, a, b = a, angle = 0) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
        c.fill();
      }
      function flower(x, y, r, color) {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          oval(
            color,
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
            r * 0.81,
            r * 0.49,
            a,
          );
        }
        oval("#f8af44", x, y, r * 0.54);
      }
      const italic = "italic bold 1px Georgia,serif";
      function logo(str, x, y, size, color, max) {
        c.save();
        c.translate(x, y);
        c.rotate(-0.048);
        c.font = italic.replace("1px", size + "px");
        c.fillStyle = color;
        c.textAlign = "center";
        c.fillText(str, 0, 0, max);
        c.restore();
      }
      function gradient(a, b, d) {
        const gr = c.createLinearGradient(0, 0, 0, 512);
        gr.addColorStop(0, a);
        gr.addColorStop(0.47, b);
        gr.addColorStop(1, d);
        return gr;
      }
      if (horizontal || vertical) {
        if (vertical) {
          c.translate(0, h);
          c.rotate(-Math.PI / 2);
          [w, h] = [h, w];
        }
        c.scale(w / 1024, h / 288);
        if (horizontal) {
          fill("#de192c", 0, 0, 1024, 288);
          oval("#ff4950", 370, 353, 460, 188, -0.13);
          oval(W, 913, 31, 264, 556, 0.39);
          oval("#38bee8", 855, 143, 134, 122, -0.2);
          oval("#164581", 855, 143, 127, 114, -0.2);
          logo("Glident", 346, 186, 202, "#9d1128", 606);
          logo("Glident", 340, 179, 202, W, 606);
          text("S T R O N G    T E E T H", 318, 249, 31, W, 526);
          text("COOL", 855, 134, 57, W, 208);
          text("MINT", 855, 184, 54, "#a7f8ff", 227);
          text("TOOTHPASTE   •   5.3 OZ", 825, 278, 18, blue, 325);
        } else {
          fill(
            foil ? gradient("#043976", "#85b6de", "#03295d") : "#f3dfb2",
            0,
            0,
            1024,
            288,
          );
          fill(foil ? "#aa1924" : green, 0, 0, 238, 288);
          logo(foil ? "Atlas" : "Lark", 117, 151, 78, W, 209);
          text("KITCHEN", 117, 191, 28, W, 189);
          oval(foil ? "#dcebf6" : "#faebc8", 628, 103, 377, 135, -0.07);
          text(
            foil ? "Aluminum Foil" : "Wax Paper",
            631,
            156,
            98,
            foil ? blue : green,
            695,
            "bold Georgia",
          );
          text(
            foil
              ? "HEAVY DUTY     /     75 SQ FT"
              : "NATURAL   •   NONSTICK     /     60 SQ FT",
            631,
            248,
            32,
            foil ? W : green,
            682,
          );
        }
        return;
      }
      c.scale(w / 512, h / 512);
      switch (shape) {
        case "blister":
          fill(gradient("#07265d", "#058aca", "#33c3bb"));
          oval("#7adad7", 530, 474, 370, 226, -0.34);
          oval(blue, 256, 97, 162, 43);
          logo("Glident", 256, 113, 61, W, 278);
          text("Dental floss", 256, 184, 68, W, 416);
          text("WAXED MINT   •   55 YD", 256, 218, 23, W, 354);
          break;
        case "spool":
          fill(W);
          oval(blue, 256, 241, 241, 151, -0.12);
          logo("Glident", 256, 293, 127, W, 410);
          text("F L O S S", 256, 453, 61, blue);
          break;
        case "pump":
          fill("#f8edcc");
          fill(green, 12, 17, 488, 5);
          fill(green, 12, 493, 488, 5);
          for (let i = 0; i < 7; i++)
            oval(
              i % 2 ? "#5b9559" : "#346538",
              76 + 55 * i,
              295 + 44 * Math.sin(i),
              35,
              76,
              i - 0.64,
            );
          oval("#feac29", 256, 309, 89, 72, -0.61);
          oval("#ffde51", 265, 303, 79, 63, -0.61);
          text("M E A D O W", 256, 83, 42, green, 393);
          logo("Hand Soap", 256, 176, 81, green, 452);
          text("LEMON VERBENA", 256, 434, 37, green);
          text("10 FL OZ", 256, 473, 24, green);
          break;
        case "tissue":
        case "dryer": {
          const tissue = shape === "tissue";
          fill(tissue ? "#376191" : "#5973b7");
          for (let i = 0; i < 32; i++)
            flower(
              ((i * 157) % 562) - 25,
              ((i * 233) % 550) - 19,
              12 + (i % 5) * 7,
              i % 2 ? "#c4ddff" : "#95a8de",
            );
          oval(tissue ? "#152f60" : "#34266a", 256, 249, 260, 175, -0.11);
          logo(tissue ? "Willow" : "Breeze", 256, 247, 113, W, 410);
          text(
            tissue ? "FACIAL TISSUES" : "DRYER SHEETS",
            256,
            315,
            38,
            W,
            421,
          );
          text(
            tissue ? "80   •   2 PLY" : "60   •   LAVENDER",
            256,
            366,
            24,
            "#f8e394",
            256,
          );
          break;
        }
        case "cotton":
          fill("#e0f7f5");
          fill("#0a566a", 0, 0, 512, 69);
          text("A Q U A   B L O O M", 256, 48, 33);
          flower(256, 165, 48, W);
          text("Cotton", 256, 321, 100, blue, 410, "bold Georgia");
          text("Rounds", 256, 399, 83, blue, 423, "bold Georgia");
          text("80   •   ULTRA SOFT", 256, 469, 31, green);
          break;
        case "firstaid":
          fill("#fffae8");
          fill(red, 0, 0, 512, 126);
          text("First Aid", 256, 94, 83, W, 430, "bold Georgia");
          text("BANDAGES", 256, 192, 60, blue);
          c.save();
          c.translate(256, 313);
          c.rotate(-0.35);
          c.beginPath();
          c.roundRect(-183, -51, 366, 102, 40);
          c.fillStyle = "#dda376";
          c.fill();
          for (let x = -144; x <= 144; x += 21)
            for (let y = -27; y <= 27; y += 18) oval("#875338", x, y, 3);
          fill("#ebbb94", -50, -50, 100, 100);
          c.restore();
          fill(blue, 0, 439, 512, 73);
          text("40   •   FLEXIBLE FABRIC", 256, 486, 30);
          break;
        case "sponge":
          fill("#164c38");
          oval("#fdda46", 256, 200, 288, 175, -0.18);
          logo("Scrubwell", 256, 249, 107, green, 437);
          text("3  •  SCRUB SPONGES", 256, 441, 52);
          break;
        case "tabs":
          fill(gradient("#082c75", "#23baca", "#113976"));
          for (let i = 0; i < 28; i++)
            oval("#ffffff55", (i * 97) % 512, (i * 111) % 512, 4 + (i % 14));
          oval(W, 256, 190, 258, 94, -0.12);
          logo("Cascade Bay", 256, 214, 78, blue, 460);
          text("DISH TABS", 256, 322, 52);
          c.save();
          c.translate(177, 402);
          c.rotate(-0.27);
          fill(W, -74, -61, 148, 122);
          fill("#1d77db", -63, -48, 126, 96);
          oval(red, 0, 0, 35);
          c.restore();
          text("24", 351, 429, 86);
          text("LEMON", 351, 464, 22);
          break;
        case "trash":
          fill("#efcb43");
          fill("#aa1626", 0, 0, 512, 119);
          logo("Stronghold", 256, 87, 77, W, 465);
          text("TRASH BAGS", 256, 188, 57, "#252523");
          for (let i = 0; i < 3; i++) {
            const x = 114 + i * 92,
              y = 326 + i * 21;
            oval("#25292e", x, y, 90, 71, 0.26);
            oval("#4e5154", x - 18, y, 44, 66, 0.3);
            fill(red, x - 17, y - 80, 65, 21);
            oval("#161a1c", x + 19, y - 82, 44, 22, -0.9);
          }
          text("30", 425, 355, 98, "#292620", 138);
          fill("#26282c", 0, 437, 512, 75);
          text("DRAWSTRING   •   13 GAL", 256, 489, 35);
          break;
      }
    },
  );
}

export function care(
  p,
  spec,
  g,
  { mesh, oval, cyl, box, paint, metal, brushed },
) {
  const { shape, width: w, height: h, depth: d } = spec,
    foil = p.name === "Foil";
  const printed = (shapeName = shape) =>
    new T.MeshStandardMaterial({
      map: print(paint, shapeName, foil),
      roughness: 0.43,
    });
  const label = printed(),
    white = 0xfafaf6,
    green = 0x1d563f,
    navy = 0x16355f;
  const film = new T.MeshStandardMaterial({
    color: 0xcaf6ff,
    roughness: 0.16,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
  });
  const face = (width, height, y, z, m = label) =>
    mesh(new T.PlaneGeometry(width, height), m, 0, y, z, g);
  function lathe(profile, material, zScale = 1) {
    const geometry = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      24,
    );
    const m = mesh(geometry, material, 0, 0, 0, g);
    m.scale.z = zScale;
    return m;
  }
  if (shape === "pump") {
    const amber = new T.MeshStandardMaterial({
      color: 0xa85219,
      roughness: 0.19,
    });
    lathe(
      [
        [0, -h / 2],
        [0.042, -h / 2],
        [0.0475, -0.106],
        [0.0475, 0.019],
        [0.046, 0.029],
        [0.041, 0.039],
        [0.021, 0.052],
        [0.018, 0.06],
        [0.018, 0.067],
        [0, 0.067],
      ],
      amber,
      (d - 0.0014) / w,
    );
    const wrap = mesh(
      new T.CylinderGeometry(0.0478, 0.0478, 0.109, 24, 1, true, -1.15, 2.3),
      label,
      0,
      -0.041,
      0,
      g,
    );
    wrap.scale.z = 0.039 / 0.0478;
    cyl(0, 0.068, 0, 0.022, 0.023, green, g);
    cyl(0, 0.083, 0, 0.009, 0.023, white, g);
    cyl(0, 0.099, 0, 0.015, 0.022, green, g);
    box(0.012, 0.108, 0, 0.063, 0.012, 0.024, green, g, 0.004);
    box(0.038, 0.1, 0, 0.011, 0.014, 0.017, green, g, 0.003);
    return;
  }
  if (shape === "blister") {
    const card = new T.Shape();
    card.moveTo(-w / 2, -h / 2);
    card.lineTo(w / 2, -h / 2);
    card.lineTo(w / 2, h / 2 - 0.009);
    card.quadraticCurveTo(w / 2, h / 2, w / 2 - 0.009, h / 2);
    card.lineTo(-w / 2 + 0.009, h / 2);
    card.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - 0.009);
    card.closePath();
    const hole = new T.Path();
    hole.absellipse(0, h / 2 - 0.009, 0.013, 0.004, 0, Math.PI * 2, true);
    card.holes.push(hole);
    const cardGeo = new T.ExtrudeGeometry(card, {
      depth: 0.002,
      bevelEnabled: false,
      curveSegments: 8,
    });
    const { position, uv } = cardGeo.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
    mesh(cardGeo, label, 0, 0, -d / 2, g);
    box(0, -0.031, -0.002, 0.066, 0.059, 0.028, white, g, 0.011);
    box(0, -0.003, -0.002, 0.065, 0.003, 0.027, navy, g);
    box(0, 0.005, -0.002, 0.066, 0.014, 0.028, white, g, 0.006);
    oval(0, 0.001, 0.012, 0.013, 0.004, 0.002, 0xb6dedf, g);
    face(0.055, 0.041, -0.031, 0.0126, printed("spool"));
    box(0, -0.027, 0.001, 0.082, 0.092, 0.036, film, g, 0.013);
    box(0, -0.027, -0.015, 0.091, 0.098, 0.003, film, g, 0.001);
    return;
  }
  if (shape === "cotton") {
    const pads = paint(64, 512, (c, W, H) => {
      c.fillStyle = "#fbfaf5";
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < H; i += 8) {
        c.fillStyle = "#cacac4";
        c.fillRect(0, i, W, 1.3);
      }
    });
    cyl(
      0,
      -0.006,
      0,
      0.047,
      0.204,
      new T.MeshStandardMaterial({
        map: pads,
        bumpMap: pads,
        bumpScale: 0.001,
      }),
      g,
    );
    mesh(
      new T.CylinderGeometry(0.0475, 0.0475, 0.121, 24, 1, true, -1.34, 2.68),
      label,
      0,
      -0.009,
      0,
      g,
    );
    cyl(0, -0.006, 0, 0.048, 0.204, film, g);
    cyl(0, 0.1, 0, 0.027, 0.008, film, g, 0.047);
    box(0, 0.105, 0, 0.072, 0.006, 0.014, 0x68b4c3, g, 0.001);
    return;
  }
  if (shape === "sponge") {
    const pores = paint(192, 192, (c, W, H) => {
      c.fillStyle = "#fffbe7";
      c.fillRect(0, 0, W, H);
      for (let j = 0; j < 3200; j++) {
        c.fillStyle = j % 3 ? "#65430739" : "#fffbef";
        c.beginPath();
        c.arc(
          (j * 73.42) % 192,
          (j * j * 27.34) % 192,
          0.6 + (j % 8) * 0.21,
          0,
          7,
        );
        c.fill();
      }
    });
    const sponge = (color) =>
      new T.MeshStandardMaterial({
        map: pores,
        bumpMap: pores,
        bumpScale: 0.002,
        color,
        roughness: 1,
      });
    const foam = sponge(0xffdf39),
      scour = sponge(0x176c49);
    for (let j = -1; j <= 1; j++) {
      box(0, j * 0.048 - 0.005, 0, w - 0.003, 0.038, d - 0.003, foam, g, 0.004);
      box(0, j * 0.048 + 0.019, 0, w - 0.004, 0.01, d - 0.004, scour, g, 0.002);
    }
    face(w - 0.002, 0.066, 0, d / 2 - 0.0006);
    box(0, 0, 0, w, h, d, film, g, 0.005);
    return;
  }
  if (shape === "tabs") {
    const pouch = new T.BoxGeometry(w, h, d, 16, 16, 2);
    const pos = pouch.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const edge = 1 - ((2 * x) / w) ** 6,
        seal = 1 - Math.max(0, (2 * y) / h) ** 5;
      const crinkle = 0.035 * Math.cos(188 * x + 33 * y);
      pos.setZ(i, z * (0.045 + edge * seal * (0.92 + crinkle)));
    }
    pouch.computeVertexNormals();
    mesh(pouch, label, 0, 0, 0, g);
    box(0, h / 2 - 0.004, 0, w, 0.008, 0.005, navy, g);

    return;
  }
  const body = {
    paste: 0xda1c32,
    firstaid: 0xfff8e4,
    tissue: 0x376191,
    dryer: 0x59438c,
    trash: 0xe9be39,
    wrap: foil ? brushed : 0xf4dbb1,
  }[shape];
  const tissue = shape === "tissue";
  const rise = tissue ? 0.029 : 0;
  box(0, -rise / 2, -0.0005, w, h - rise, d - 0.001, body, g, 0.0016);
  face(w - 0.002, h - rise - 0.002, -rise / 2, d / 2);
  if (tissue) {
    oval(0, h / 2 - rise, 0, 0.061, 0.001, 0.026, navy, g);
    const sheet = new T.PlaneGeometry(0.102, rise, 18, 4);
    const pos = sheet.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        t = pos.getY(i) / rise + 0.5;
      pos.setZ(i, 0.009 * Math.sin(x * 212 + t * 0.7));
      pos.setY(i, pos.getY(i) - 0.006 * t * Math.abs(Math.sin(x * 75)));
      pos.setX(i, x * (0.81 + 0.19 * t));
    }
    sheet.computeVertexNormals();
    mesh(
      sheet,
      new T.MeshStandardMaterial({ color: white, side: T.DoubleSide }),
      0,
      h / 2 - rise / 2,
      0,
      g,
    );
  } else if (shape === "wrap") {
    const panel = face(d - 0.002, h - 0.002, 0, 0);
    panel.position.x = w / 2 + 0.0002;
    panel.rotation.y = Math.PI / 2;
    box(
      -w / 2 + 0.004,
      0,
      d / 2 - 0.001,
      0.003,
      h,
      0.002,
      foil ? metal : green,
      g,
    );
  } else {
    const top = face(w - 0.005, d - 0.004, h / 2 + 0.0001, 0);
    top.rotation.x = -Math.PI / 2;
    box(-w / 2 + 0.002, -0.001, 0, 0.002, h - 0.004, d - 0.002, body, g);
  }
}
