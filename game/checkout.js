import * as T from "three";

// Only a new run may reassign the cashier. The live position belongs to the
// staff model, collision system and caption anchor for the entire shift.
export function checkoutShift(lanes, position, setSigns, random = Math.random) {
  let openLane;
  return {
    get openLane() { return openLane; },
    start() {
      const choices = lanes.filter((lane) => lane !== openLane);
      openLane = choices[Math.floor(random() * choices.length)] ?? lanes[0];
      position.set(openLane.x + 0.23, 0, openLane.z + 0.74);
      setSigns(openLane);
    },
  };
}

export function approachLane(lanes, pos, forwardZ) {
  return lanes.find((lane) =>
    Math.abs(pos.x - lane.x) < 1.56 && pos.z > lane.z - 2.46 &&
    pos.z < lane.z && forwardZ > 0.42
  );
}

// The local positive Z side faces the customer. Each lane shares its printed
// surfaces so the main scene can batch the four fixtures by material.
export function checkout({
  lanes,
  group,
  box,
  cyl,
  mesh,
  paint,
  metal,
  brushed,
  steel,
  lumber,
  shade,
  still,
  green,
  belt,
}) {
  const rubber = 0x182122;
  const ivory = 0xf6eedc;
  const switches = [];
  const glass = new T.MeshStandardMaterial({
    color: 0x122127,
    metalness: 0.26,
    roughness: 0.09,
  });
  function print(w, h, draw, light = false) {
    const map = paint(w, h, draw);
    return light
      ? new T.MeshBasicMaterial({ map })
      : new T.MeshStandardMaterial({ map, roughness: 0.54 });
  }
  function face(p, x, y, z, w, h, m) {
    const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z, p);
    o.castShadow = false;
    return o;
  }
  function text(c, x, y, word, font, color = "#fff6de") {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = font;
    c.fillStyle = color;
    c.fillText(word, x, y);
  }
  const brand = print(512, 256, (c, w, h) => {
    c.fillStyle = "#b98453";
    c.fillRect(0, 0, w, h);
    text(c, 256, 61, "HOLY", "bold 112px Georgia", "#124637");
    text(c, 256, 161, "FOODS", "bold 112px Georgia", "#124637");
    text(
      c,
      256,
      234,
      "L I N C O L N   P A R K",
      "bold 22px sans-serif",
      "#124637",
    );
  });
  const screen = print(
    512,
    288,
    (c, w, h) => {
      const gradient = c.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, "#15332e");
      gradient.addColorStop(1, "#085743");
      c.fillStyle = gradient;
      c.fillRect(0, 0, w, h);
      text(
        c,
        256,
        48,
        "H O L Y   F O O D S",
        "bold 25px sans-serif",
        "#f5c989",
      );
      text(c, 256, 152, "Welcome", "italic bold 78px Georgia");
      text(c, 256, 237, "LINCOLN PARK   •   CHICAGO", "bold 18px sans-serif");
    },
    true,
  );
  const closed = print(512, 288, (c, w, h) => {
    c.fillStyle = "#36201c";
    c.fillRect(0, 0, w, h);
    text(c, 256, 97, "CLOSED", "bold 92px sans-serif", "#ffb99b");
    text(c, 256, 201, "Please use the green lane", "bold 33px sans-serif");
  }, true);
  const terminal = print(
    192,
    148,
    (c, w, h) => {
      c.fillStyle = "#172933";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#90ebca";
      c.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(66, 57, 9 + i * 13, -0.79, 0.79);
        c.stroke();
      }
      text(c, 96, 116, "Contactless", "bold 22px sans-serif");
    },
    true,
  );
  const register = print(
    384,
    240,
    (c, w, h) => {
      c.fillStyle = "#132f35";
      c.fillRect(0, 0, w, h);
      text(c, 70, 26, "Register", "bold 25px sans-serif");
      text(c, 317, 26, "$0.00", "bold 27px monospace");
      for (let i = 0; i < 12; i++) {
        c.fillStyle = ["#25786e", "#366071", "#ae793e"][i % 3];
        c.fillRect(167 + (i % 3) * 71, 57 + Math.floor(i / 3) * 44, 65, 39);
      }
      c.fillStyle = "#cdded9";
      c.fillRect(9, 57, 147, 171);
    },
    true,
  );
  // Seasonal recipe booklets with printed, illustrated covers. The rack
  // contains no grocery props that would compete with selectable stock.
  const guides = [
    ["GROVE", "Citrus season", "#e3b640", "#ca4d29", "#ffd574"],
    ["TABLE", "Summer salads", "#34645d", "#8fb14c", "#d0ea9e"],
    ["BITE", "Easy snacks", "#b6452b", "#f1a441", "#fff0ab"],
    ["BAKE", "Weekend pies", "#453346", "#c2593f", "#ffbd66"],
    ["FRESH", "Garden herbs", "#39736d", "#abd26b", "#387958"],
  ].map(([name, topic, bg, rind, fruit]) =>
    print(256, 320, (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      text(c, 128, 19, "THE HOLY FOODS JOURNAL", "bold 12px sans-serif");
      text(c, 128, 59, name, "bold 62px Georgia");
      for (const [x, y, a, r] of [
        [43, 166, -0.25, 1.3],
        [190, 140, 0.17, 1],
        [147, 214, -0.4, 0.74],
      ]) {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        c.scale(r, r * 0.85);
        c.fillStyle = rind;
        c.beginPath();
        c.arc(0, 0, 66, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = fruit;
        for (let j = 0; j < 8; j++) {
          c.rotate(Math.PI / 4);
          c.beginPath();
          c.arc(0, 0, 56, 0.047, 0.737);
          c.lineTo(0, 0);
          c.fill();
        }
        c.restore();
      }
      c.fillStyle = bg;
      c.fillRect(0, 254, w, 66);
      text(c, 128, 277, topic, "italic bold 30px Georgia");
      text(
        c,
        128,
        306,
        "RECIPES    /    COLLECT & KEEP",
        "bold 11px sans-serif",
      );
    }),
  );
  // The cover is the front face. A second paper face just behind the
  // illustration can bleed through at a distance or at grazing angles.
  const pages = new T.BoxGeometry(0.219, 0.276, 0.047);
  const indices = Array.from(pages.index.array);
  const front = pages.groups[4];
  indices.splice(front.start, front.count);
  pages.clearGroups();
  pages.setIndex(indices);
  const covers = guides.map(({map}) => new T.MeshLambertMaterial({map}));
  function rack(g, number) {
    box(1.034, 0.456, 0.228, 1.275, 0.708, 0.07, steel, g);
    for (let row = 0; row < 2; row++) {
      const y = 0.18 + row * 0.324;
      box(1.034, y, 0.301, 1.258, 0.025, 0.165, lumber[3], g);
      for (let i = 0; i < 5; i++) {
        const x = 0.553 + i * 0.24;
        const stack = group(x, y + 0.153, 0.31, g);
        stack.rotation.x = -0.135;
        mesh(pages, ivory, 0, 0, 0, stack);
        face(
          stack,
          0,
          0,
          0.0235,
          0.219,
          0.276,
          covers[(i + number + row * 2) % covers.length],
        );
      }
      box(1.034, y + 0.054, 0.368, 1.255, 0.02, 0.014, brushed, g);
      for (const x of [0.417, 1.651])
        box(x, y + 0.083, 0.317, 0.018, 0.17, 0.13, steel, g);
    }
  }
  function laneLight(g, number, lit) {
    const post = group(0.915, 0, -0.503, g);
    cyl(0, 1.61, 0, 0.026, 1.52, brushed, post);
    cyl(0, 0.964, 0, 0.05, 0.09, steel, post);
    box(0, 2.533, 0, 0.612, 0.709, 0.182, green, post, 0.041);
    const signMap = (open) => print(
      384,
      448,
      (c, w, h) => {
        c.fillStyle = open ? "#0d4436" : "#392c2b";
        c.fillRect(0, 0, w, h);
        text(c, 192, 60, "C H E C K O U T", "bold 33px sans-serif", "#fbdc9a");
        text(c, 192, 234, "0" + number, "900 247px sans-serif");
        text(c, 192, 389, open ? "●  OPEN" : "CLOSED", "bold 53px sans-serif", open ? "#99edbe" : "#ffad94");
      },
      true,
    );
    const sign = signMap(false);
    const on = signMap(true).map, off = sign.map;
    for (const dir of [-1, 1])
      face(post, 0, 2.533, 0.092 * dir, 0.58, 0.67, sign).rotation.y =
        dir < 0 ? Math.PI : 0;
    box(0, 2.889, 0, 0.556, 0.033, 0.152, lit, post, 0.01);
    box(0, 2.158, 0, 0.521, 0.026, 0.153, metal, post);
    return (open) => { sign.map = open ? on : off; };
  }
  function station(g, lit, customer) {
    // Dual-sided cashier display, scanner/scales and independent card reader.
    const pos = group(0.435, 0.952, -0.505, g);
    pos.rotation.y = -0.19;
    cyl(0, 0.018, 0, 0.052, 0.038, steel, pos);
    cyl(0, 0.09, 0, 0.028, 0.177, brushed, pos);
    const monitor = group(0, 0.31, 0, pos);
    monitor.rotation.x = -0.096;
    box(0, 0, 0, 0.432, 0.282, 0.064, rubber, monitor, 0.018);
    face(monitor, 0, 0, 0.033, 0.393, 0.229, customer);
    face(monitor, 0, 0, -0.033, 0.4, 0.25, register).rotation.y = Math.PI;
    box(0, -0.128, 0.033, 0.03, 0.004, 0.003, lit, monitor);
    box(-0.205, 0.963, -0.113, 0.544, 0.036, 0.591, brushed, g, 0.014);
    box(-0.205, 0.981, -0.113, 0.378, 0.009, 0.29, glass, g);
    box(-0.205, 0.987, -0.113, 0.294, 0.002, 0.003, scanLine, g);
    for (const x of [-0.424, 0.014])
      for (let i = 0; i < 4; i++)
        box(x + 0.009 * i, 0.982, -0.113, 0.003, 0.003, 0.395, steel, g);
    const reader = group(-0.693, 0.951, 0.118, g);
    reader.rotation.y = 0.43;
    cyl(0, 0.079, 0, 0.027, 0.158, steel, reader);
    cyl(0, 0.013, 0, 0.068, 0.025, rubber, reader);
    const pad = group(0, 0.195, 0, reader);
    pad.rotation.x = -0.754;
    box(0, 0, 0, 0.156, 0.238, 0.052, rubber, pad, 0.017);
    face(pad, 0, 0.047, 0.027, 0.132, 0.102, terminal);
    for (let row = 0; row < 4; row++)
      for (let j = 0; j < 3; j++)
        box(
          (j - 1) * 0.039,
          -0.026 - row * 0.022,
          0.028,
          0.032,
          0.016,
          0.009,
          row === 3 ? [0xcf5436, 0xe5a93e, 0x55ab7d][j] : brushed,
          pad,
        );
    box(0, -0.118, 0, 0.105, 0.004, 0.014, glass, pad);
  }
  const scanLine = new T.MeshBasicMaterial({ color: 0xff4846 });
  function bagging(g) {
    // Low return table with a rear paper bag dispenser.
    box(-1.301, 0.409, -1.23, 0.843, 0.794, 1.34, green, g, 0.027);
    box(-1.301, 0.829, -1.234, 0.899, 0.058, 1.366, brushed, g, 0.019);
    for (const x of [-1.714, -0.89])
      box(x, 0.884, -1.239, 0.024, 0.058, 1.29, steel, g);
    for (let i = 0; i < 8; i++)
      box(-1.577 + i * 0.079, 0.862, -0.997, 0.013, 0.008, 0.712, brushed, g);
    box(-1.301, 0.997, -1.636, 0.701, 0.281, 0.373, steel, g, 0.017);
    for (let i = 0; i < 6; i++) {
      const z = -1.751 + i * 0.048;
      box(-1.301, 1.266, z, 0.428, 0.534, 0.029, 0xb98453, g);
      mesh(
        new T.TorusGeometry(0.081, 0.005, 5, 16, Math.PI),
        0x935b25,
        -1.301,
        1.532,
        z,
        g,
      );
      if (i === 5) face(g, -1.301, 1.34, z + 0.015, 0.358, 0.179, brand);
    }
    box(-1.086, 0.979, -0.113, 1.183, 0.014, 0.61, brushed, g);
    for (let i = 0; i < 10; i++)
      box(-1.585 + i * 0.111, 0.988, -0.113, 0.028, 0.009, 0.551, brushed, g);
  }
  for (const { x, z, number } of lanes) {
    const g = group(x, 0, z, still);
    g.rotation.y = Math.PI;
    shade(0, 0.008, -0.094, 4.35, 1.59, g);
    shade(-1.3, 0.008, -1.139, 1.514, 2.144, g);
    box(0, 0.078, -0.118, 3.271, 0.143, 0.659, rubber, g);
    box(0, 0.457, -0.118, 3.42, 0.755, 0.71, green, g, 0.034);
    for (let i = 0; i < 18; i++)
      box(
        -1.637 + i * 0.11,
        0.462,
        0.244,
        0.093,
        0.691,
        0.029,
        lumber[i % 6],
        g,
      );
    box(-0.684, 0.154, 0.274, 2.019, 0.044, 0.043, brushed, g);
    box(0, 0.855, -0.107, 3.544, 0.073, 0.907, steel, g, 0.014);
    box(0, 0.919, -0.107, 3.525, 0.064, 0.911, brushed, g, 0.015);
    box(0, 0.846, 0.347, 3.469, 0.02, 0.016, metal, g);
    // Infeed rollers span the width of the belt. Rails clear the scanner.
    box(0.898, 0.959, -0.102, 1.529, 0.039, 0.614, belt, g, 0.014);
    for (const x of [0.121, 1.674])
      cyl(x, 0.952, -0.102, 0.028, 0.613, brushed, g).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      const z = -0.102 + side * 0.336;
      box(0.907, 0.983, z, 1.624, 0.068, 0.041, brushed, g, 0.01);
      box(0.907, 1.019, z, 1.609, 0.009, 0.023, rubber, g);
    }
    box(1.73, 0.972, -0.102, 0.035, 0.05, 0.704, steel, g);
    box(1.5, 0.996, -0.102, 0.036, 0.036, 0.498, green, g, 0.005).rotation.y =
      0.069;
    // Black anti-fatigue mat in the cashier's standing bay.
    box(0.018, 0.014, -1.068, 1.55, 0.022, 0.907, rubber, g);
    rack(g, number);
    bagging(g);
    // The static geometry is merged by material. Keep a material per bay
    // and swap maps only on reset, never rebuild the store to change a light.
    const lit = new T.MeshBasicMaterial({ color: 0xc76853 });
    const customer = closed.clone();
    station(g, lit, customer);
    const setLight = laneLight(g, number, lit);
    switches.push((lane) => {
      const open = lane.number === number;
      lit.color.setHex(open ? 0x85ffb4 : 0xc76853);
      customer.map = open ? screen.map : closed.map;
      setLight(open);
    });
  }
  return (lane) => switches.forEach((set) => set(lane));
}
