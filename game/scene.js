import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import layout from "./assets/loaves.json";
import { ryeModel, ryeTray } from "./rye.js";
import italian from "./assets/Italian.glb";
import sour from "./assets/Sourdough.glb";
import flour from "./assets/Sourdough.jpg";
import crust from "./assets/Italian.jpg";

const pine = 0x13402f,
  green = 0x235540,
  cream = 0xffeed2,
  charcoal = 0x20312b,
  brass = 0xd99c46;
export async function makeShop(canvas, market = null) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.025, 72);
  camera.rotation.order = "YXZ";
  world.background = new T.Color(0xfaf0d2);
  world.fog = new T.FogExp2(0xfadcb2, market ? 0.014 : 0.033);
  const still = new T.Group();
  world.add(still);
  let seed = 477;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cache = new Map();
  const mat = (c) => {
    if (c.isMaterial) return c;
    if (!cache.has(c))
      cache.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.72 }));
    return cache.get(c);
  };
  const metal = new T.MeshStandardMaterial({
    color: brass,
    metalness: 0.29,
    roughness: 0.35,
  });
  const mesh = (g, c, x, y, z, p = still) => {
    const m = new T.Mesh(g, mat(c));
    p.add(m);
    m.position.set(x, y, z);
    m.castShadow = !m.material.transparent && !m.material.isMeshBasicMaterial;
    m.receiveShadow = true;
    return m;
  };
  const group = (x, y, z, p = still) => {
    const a = new T.Group();
    p.add(a);
    a.position.set(x, y, z);
    return a;
  };
  const cube = new T.BoxGeometry();
  function box(x, y, z, w, h, d, c, p, r = 0) {
    const a = mesh(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : cube,
      c,
      x,
      y,
      z,
      p,
    );
    if (!r) a.scale.set(w, h, d);
    return a;
  }
  function cyl(x, y, z, r, h, c, p, b = r) {
    return mesh(new T.CylinderGeometry(r, b, h, 24), c, x, y, z, p);
  }
  const ball = new T.SphereGeometry(1, 12, 10);
  function oval(x, y, z, w, h, d, c, p) {
    const a = mesh(ball, c, x, y, z, p);
    a.scale.set(w, h, d);
    return a;
  }
  function paint(w, h, draw) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    draw(el.getContext("2d"), w, h);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function panel(x, y, z, w, h, bg, lines, p) {
    const map = paint(1024, Math.round((1024 * h) / w), (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (const [text, cy, size, style = "800", fill = "#fff5d9"] of lines) {
        c.font =
          style +
          " " +
          Math.round(H * size) +
          "px " +
          (style.includes("italic") || style === "bold"
            ? "Georgia,serif"
            : "DM, sans-serif");
        c.fillStyle = fill;
        c.fillText(text, W / 2, H * cy, W * 0.934);
      }
    });
    const a = mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map, roughness: 0.85 }),
      x,
      y,
      z,
      p,
    );
    a.castShadow = false;
    return a;
  }
  const wood = new T.MeshStandardMaterial({
    map: paint(1024, 512, (c, w, h) => {
      c.fillStyle = "#be8050";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4600; i++) {
        const y = rng() * h,
          x = rng() * w;
        c.strokeStyle = rng() > 0.5 ? "#4b1f0b20" : "#ffc98632";
        c.lineWidth = 0.2 + rng() * 1.7;
        c.beginPath();
        c.moveTo(x - 260, y);
        c.quadraticCurveTo(x, y + rng() * 6, x + 260, y + rng() * 2);
        c.stroke();
      }
    }),
    roughness: 0.56,
  });
  const shadowMap = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 5, 64, 64, 64);
    g.addColorStop(0, "#170c03d0");
    g.addColorStop(0.64, "#220e0350");
    g.addColorStop(1, "#10050000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const dark = new T.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.8,
  });
  function shade(x, y, z, w, d, p) {
    const a = mesh(new T.PlaneGeometry(w, d), dark, x, y, z, p);
    a.rotation.x = -Math.PI / 2;
    return a;
  }
  const warm = new T.MeshBasicMaterial({ color: 0xfff1bc });
  const hemi = new T.HemisphereLight(0xfff5e1, 0xffd0ad, 1.04);
  world.add(hemi);
  const sun = new T.DirectionalLight(0xffe6c6, 1.95);
  sun.position.set(-3.6, 6, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -5,
    right: 5,
    bottom: -4,
    top: 5,
    near: 0.1,
    far: 16,
  });
  sun.shadow.normalBias = 0.002;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 3;
  world.add(sun);
  function light(x, y, z, c, power, d) {
    const a = new T.PointLight(c, power, d, 2);
    a.position.set(x, y, z);
    world.add(a);
  }
  light(0.88, 2.1, 0.38, 0xffca76, 1.4, 2.3);
  light(-1.04, 2.08, 0.38, 0xffdfae, 1.7, 2.3);
  light(2.8, 2.5, 2.7, 0xffe1b4, 4, 4.6);
  const counter = group(0, 1.02, 0);
  box(0, -0.55, 0, 4.76, 0.94, 0.87, pine, counter, 0.03);
  for (let i = -11; i < 12; i++)
    box(i * 0.202, -0.557, 0.442, 0.011, 0.79, 0.025, green, counter);
  box(0, -0.883, 0.46, 4.78, 0.036, 0.055, metal, counter);
  box(0, -0.104, 0.46, 4.81, 0.024, 0.054, metal, counter);
  box(0, -0.04, 0, 4.94, 0.08, 1.028, wood, counter, 0.012);
  shade(0, 0.01, 0, 6.76, 2.4);
  box(0, 0.716, -0.99, 1.69, 0.448, 0.068, wood, counter, 0.028);
  box(0, 0.716, -0.946, 1.64, 0.411, 0.052, pine, counter, 0.019);
  panel(
    0,
    0.716,
    -0.918,
    1.608,
    0.379,
    "#184633",
    [
      ["HOLY FOODS", 0.38, 0.42, "bold"],
      [
        "B A K E R Y     /     L I N C O L N   P A R K",
        0.79,
        0.112,
        "800",
        "#f4be71",
      ],
    ],
    counter,
  );
  for (const i of [-1, 1])
    box(i * 0.61, 1.996, -0.971, 0.012, 2.21, 0.012, metal, counter);
  function lamp(x, y, z, p) {
    cyl(x, (y + 4.3) / 2, z, 0.008, 4.3 - y, charcoal, p);
    cyl(x, y, z, 0.092, 0.182, metal, p, 0.206);
    cyl(x, y - 0.092, z, 0.208, 0.012, metal, p);
    oval(x, y - 0.1, z, 0.074, 0.072, 0.074, warm, p);
  }
  for (const x of [-1.84, -1.08, 1.08, 1.84]) lamp(x, 2.072, -0.529);
  function basketTray(x, name, price) {
    const g = group(x, 0.008, -0.055, counter);
    box(0, 0.024, 0, 0.678, 0.041, 0.584, wood, g, 0.012);
    shade(0, 0.047, 0, 0.895, 0.751, g);
    function xy(t, r, h) {
      return new T.Vector3(
        (0.344 + r) * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.35,
        h,
        (0.304 + r) * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.35,
      );
    }
    for (let i = 0; i < 11; i++) {
      const pts = Array.from({ length: 192 }, (_, k) => {
        let a = (k * Math.PI) / 96;
        return xy(
          a,
          i * 0.0016 + 0.002 * Math.cos(a * 28 + i * Math.PI),
          0.034 + i * 0.0094,
        );
      });
      mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts, true),
          180,
          i === 10 ? 0.007 : 0.0053,
          5,
          true,
        ),
        [0xcb883e, 0xe5ae63, 0xb87637][i % 3],
        0,
        0,
        0,
        g,
      );
    }
    for (let k = 0; k < 56; k++) {
      const v = xy((k * Math.PI) / 28, 0.009, 0.085);
      cyl(v.x, v.y, v.z, 0.005, 0.112, 0xedb873, g);
    }
    box(0, 0.087, 0.38, 0.344, 0.157, 0.029, wood, g, 0.009);
    panel(
      0,
      0.087,
      0.396,
      0.324,
      0.14,
      "#252621",
      [
        [name, 0.38, 0.4, "italic bold"],
        [price + "   /   LOAF", 0.77, 0.135],
      ],
      g,
    );
  }
  const shift = market ? -0.39 : 0;
  basketTray(-0.39 + shift, "Italian", "$4.49");
  basketTray(0.39 + shift, "Sourdough", "$6.99");
  if (market) basketTray(0.78, "Rye bread", "$6.49");
  const loader = new GLTFLoader();
  async function breadModel(bytes, url) {
    const { scene } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
    const map = await new T.TextureLoader().loadAsync(url);
    map.colorSpace = T.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = 8;
    const m = scene.children[0];
    m.material = new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.0018,
      roughness: 0.82,
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  const models = {
    Italian: await breadModel(italian, crust),
    Sourdough: await breadModel(sour, flour),
  };
  const loaves = [];
  const positions = layout.map(([name, x, ...rest]) => [name, x + shift, ...rest]);
  if (market) {
    models["Rye bread"] = ryeModel(paint);
    positions.push(...ryeTray(0.78));
  }
  for (const [name, x, y, z, a, b, c] of positions) {
    const m = models[name].clone();
    m.material = m.material.clone();
    m.name = name;
    m.position.set(x, z + 1.02, -y);
    m.rotation.set(a, c, -b, "YZX");
    m.userData.original = m.position.clone();
    m.userData.spin = m.quaternion.clone();
    world.add(m);
    loaves.push(m);
    if (z < 0.26) {
      const foot = shade(
        x,
        1.076,
        -y,
        name === "Italian" ? 0.25 : 0.41,
        name === "Italian" ? 0.55 : name === "Rye bread" ? 0.245 : 0.39,
        world,
      );
      m.addEventListener("removed", () => (foot.visible = false));
      m.addEventListener("added", () => (foot.visible = m.parent === world));
    }
  }
  // Shelves, wrappers and a sample display.
  const palette = [
    0x94472d, 0xc57826, 0x405e4c, 0x97a08a, 0xe5cb95, 0x723e31, 0xc49456,
  ];
  const packs = palette.map(
    (color, i) =>
      new T.MeshStandardMaterial({
        map: paint(192, 256, (c, w, h) => {
          c.fillStyle = "#" + color.toString(16).padStart(6, "0");
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#ffedcd";
          c.fillRect(8, 21, w - 16, 158);
          c.fillStyle = "#1f402b";
          c.textAlign = "center";
          c.font = "bold 22px Georgia";
          c.fillText("HOLY FOODS", 96, 60);
          c.font = "bold 23px DM";
          c.fillText(
            ["OLIVE", "HONEY", "OATS", "SEA SALT", "FLOUR", "COFFEE", "GRAINS"][
              i
            ],
            96,
            151,
          );
          c.fillStyle = "#" + color.toString(16);
          c.beginPath();
          c.arc(96, 99, 26, 0, 7);
          c.fill();
          c.fillStyle = "#ffecc7";
          c.font = "bold 15px DM";
          c.fillText("MARKET   •   365 g", 96, 223);
        }),
      }),
  );
  function shelf(x, z, rot, width) {
    const g = group(x, 0, z);
    g.rotation.y = rot;
    box(0, 1.49, -0.164, width, 2.98, 0.116, 0x563724, g);
    for (let k = 0; k < 7; k++) {
      let y = 0.122 + k * 0.392;
      box(0, y, 0, width, 0.049, 0.497, wood, g);
      box(0, y - 0.017, 0.25, width, 0.009, 0.012, metal, g);
      const count = Math.floor(width / 0.192);
      for (let j = 0; j < count; j++) {
        const u = (j - (count - 1) / 2) * 0.192,
          type = (Math.floor(j / 4) + k * 2) % 7;
        if (k % 2) {
          cyl(u, y + 0.152, 0.095, 0.081, 0.243, palette[type], g);
          cyl(u, y + 0.279, 0.095, 0.083, 0.026, metal, g);
          cyl(u, y + 0.152, 0.095, 0.082, 0.135, cream, g);
          box(u, y + 0.152, 0.178, 0.081, 0.034, 0.01, green, g);
        } else box(u, y + 0.175, 0.091, 0.171, 0.29, 0.185, packs[type], g);
        if (j % 3 === 0) box(u, y, 0.255, 0.079, 0.033, 0.005, cream, g);
      }
    }
    for (let j = -1; j < 2; j++)
      box(j * (width / 2 - 0.022), 1.49, 0.222, 0.036, 2.95, 0.067, wood, g);
    box(0, 2.944, 0, width, 0.109, 0.56, wood, g);
  }
  if (!market) shelf(0, -1.778, 0, 7.44);
  if (!market) shelf(-4.27, 1.328, Math.PI / 2, 5.89);
  if (!market) shelf(4.27, 0.104, -Math.PI / 2, 3.8);
  // Checkout faces the bakery so the player can see it on a right turn.
  function checkout(x, z, yaw, number, belt = charcoal) {
    const till = group(x, 0, z);
    till.rotation.y = yaw;
    box(0, 0.475, 0, 2.371, 0.95, 0.83, green, till, 0.045);
    box(0, 0.975, 0, 2.493, 0.079, 0.948, wood, till, 0.014);
    box(-0.431, 1.024, 0, 1.286, 0.035, 0.68, belt, till, 0.012);
    for (let i of [-1, 1])
      box(-0.43, 1.06, i * 0.361, 1.35, 0.067, 0.039, metal, till);
    cyl(0.622, 1.168, 0.017, 0.041, 0.32, charcoal, till);
    box(0.622, 1.353, 0.04, 0.572, 0.367, 0.063, charcoal, till, 0.016);
    panel(
      0.622,
      1.353,
      0.074,
      0.539,
      0.33,
      "#193d33",
      [
        ["READY", 0.42, 0.23],
        ["Tap to pay", 0.72, 0.126],
      ],
      till,
    );
    box(0, 2.569, 0, 2.474, 0.59, 0.118, metal, till, 0.031);
    panel(
      0,
      2.569,
      0.063,
      2.439,
      0.553,
      "#124733",
      [["0" + number + "   CHECKOUT", 0.52, 0.46]],
      till,
    );
    for (let i of [-1, 1])
      box(i * 0.87, 3.544, 0, 0.023, 1.42, 0.023, metal, till);
    panel(
      0,
      0.534,
      0.421,
      1.53,
      0.39,
      "#194d38",
      [
        ["HOLY FOODS", 0.47, 0.38, "bold"],
        ["L I N C O L N   P A R K", 0.81, 0.105],
      ],
      till,
    );
    shade(x, 0.008, z, 3.3, 2);
    // Kraft shopping bags, checkout branding and small impulse goods.
    for (let i = 0; i < 5; i++) {
      const x = (market ? -0.874 : 0.14) - i * 0.042,
        z = -0.21 - i * 0.042;
      box(x, 1.235, z, 0.246, 0.414, 0.048, 0xc79354, till, 0.004);
      mesh(
        new T.TorusGeometry(0.051, 0.005, 5, 20, Math.PI),
        0x935b25,
        x,
        1.44,
        z,
        till,
      );
      if (i === 0)
        panel(
          x,
          1.26,
          z + 0.026,
          0.19,
          0.097,
          "#c49354",
          [
            ["HOLY", 0.27, 0.39, "bold", "#264634"],
            ["FOODS", 0.71, 0.39, "bold", "#264634"],
          ],
          till,
        );
    }
    if (!market) {
      box(0, 1.692, -0.674, 2.44, 1.67, 0.048, wood, till);
      box(0, 1.699, -0.638, 2.35, 1.57, 0.026, pine, till);
      panel(
        0,
        1.941,
        -0.617,
        2.22,
        0.67,
        "#164433",
        [
          ["Thank you", 0.42, 0.51, "italic bold"],
          [
            "F O R   S H O P P I N G   L O C A L",
            0.84,
            0.086,
            "800",
            "#ebc284",
          ],
        ],
        till,
      );
    }
    for (let i = 0; i < 7; i++) {
      box(
        1.047,
        1.102 + i * 0.027,
        -0.123,
        0.207,
        0.026,
        0.325,
        packs[(i + 2) % 7],
        till,
      );
    }
    for (let i = 0; i < 6; i++)
      box(
        0.622 + ((i % 3) - 1) * 0.056,
        1.062 + Math.floor(i / 3) * 0.03,
        0.256,
        0.052,
        0.03,
        0.024,
        charcoal,
        till,
      );
  }
  if (!market) checkout(3.75, 3.51, -Math.PI / 2, 3);
  // Terrazzo, timber ceiling and the storefront.
  const tile = paint(768, 768, (c, w, h) => {
    c.fillStyle = "#cebc9f";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 23000; i++) {
      c.fillStyle = i % 2 ? "#73411b22" : "#fff8dc55";
      c.fillRect(rng() * w, rng() * h, 1 + rng() * 2, rng() * 2 + 1);
    }
    c.strokeStyle = "#8f735559";
    c.lineWidth = 2;
    c.strokeRect(0, 0, w, h);
  });
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  let displays;
  if (market) {
    sun.position.set(-11, 28, 23);
    sun.target.position.set(0, 0, 15);
    world.add(sun.target);
    Object.assign(sun.shadow.camera, {
      left: -30,
      right: 30,
      top: 30,
      bottom: -30,
      far: 69,
    });
    sun.shadow.normalBias = 0.019;
    hemi.intensity = 1.62;
    displays = await market({
      renderer,
      world,
      still,
      group,
      mat,
      mesh,
      box,
      cyl,
      oval,
      shade,
      paint,
      panel,
      metal,
      wood,
      warm,
      tile,
      shelf,
      rng,
      lamp,
      checkout,
      loaves,
    });
  } else {
    tile.repeat.set(10, 10);
    box(
      0,
      -0.06,
      2.1,
      10,
      0.12,
      10,
      new T.MeshStandardMaterial({ map: tile, roughness: 0.56 }),
    );
    for (const i of [-1, 1]) {
      box(i * 4.62, 2, 2, 0.26, 4.44, 9, 0xc6b494);
      box(0, 2.1, 2.17 + i * 4.362, 9.3, 4.4, 0.13, 0xe1ccaa);
    }
    box(0, 4.25, 2.2, 9.21, 0.09, 9, cream).castShadow = false;
    for (let i = -2; i <= 6; i++) {
      box(0, 4.093, i, 9.4, 0.18, 0.146, wood).castShadow = false;
      if (i % 2 === 0)
        for (let k of [-1, 1]) box(k * 1.94, 3.956, i, 2.21, 0.023, 0.09, warm);
    }
    for (let i = -2; i <= 2; i++) {
      box(
        i * 1.75,
        2.153,
        6.37,
        1.703,
        3.02,
        0.04,
        new T.MeshBasicMaterial({ color: 0xfdf4d5 }),
      );
      box(i * 1.75, 1.02, 6.305, 1.703, 0.776, 0.057, 0x92ac75);
      box(i * 1.75, 2.155, 6.26, 0.034, 3.058, 0.066, pine);
    }
    for (let h of [0.643, 1.366, 2.987, 3.677])
      box(0, h, 6.242, 8.925, 0.058, 0.094, green);
    for (const x of [-3.72, 3.74, -2.163, 2.134]) {
      cyl(x, 0.303, 5.572, 0.322, 0.593, 0xb0643e, still, 0.238);
      for (let i = 0; i < 21; i++) {
        const a = rng() * Math.PI * 2;
        const leaf = oval(
          x + 0.236 * Math.cos(a),
          0.966 + rng() * 0.49,
          5.572 + 0.234 * Math.sin(a),
          0.119,
          0.61,
          0.038,
          [0x316030, 0x58823a, 0x153f2a][i % 3],
        );
        leaf.rotation.set(0.55 * Math.sin(a), -a, -0.55 * Math.cos(a));
      }
    }
  }
  // Merge static geometry per material. Movable loaves stay separate.
  still.updateMatrixWorld(true);
  const batches = new Map();
  still.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    const key = o.material.uuid + o.castShadow;
    if (!batches.has(key))
      batches.set(key, { material: o.material, cast: o.castShadow, parts: [] });
    batches.get(key).parts.push(g);
  });
  world.remove(still);
  for (const { material, parts, cast } of batches.values()) {
    const a = mesh(mergeGeometries(parts), material, 0, 0, 0, world);
    a.castShadow = cast;
    parts.forEach((g) => g.dispose());
  }
  const overlay = new T.Scene(),
    hands = new T.PerspectiveCamera(55, 1, 0.012, 3);
  overlay.add(new T.HemisphereLight(0xffeecd, 0xffccb3, 1.78));
  const key = new T.DirectionalLight(0xfff3db, 1.7);
  key.position.set(-1, 3, 2);
  overlay.add(key);
  const basket = group(0, 0, 0, overlay);
  box(0, 0, 0, 0.434, 0.014, 0.305, 0x11855b, basket, 0.005);
  for (const i of [-1, 1]) {
    for (let j = -9; j <= 9; j++)
      box(j * 0.023, 0.093, i * 0.147, 0.012, 0.185, 0.008, 0x037651, basket);
    for (let j = -6; j <= 6; j++)
      box(i * 0.211, 0.093, j * 0.023, 0.008, 0.185, 0.012, 0x037651, basket);
    for (let y of [0.022, 0.097, 0.171]) {
      box(0, y, i * 0.147, 0.438, 0.019, 0.018, 0x11855b, basket);
      box(i * 0.212, y, 0, 0.018, 0.019, 0.309, 0x11855b, basket);
    }
    box(
      i * 0.211,
      0.22,
      -0.061,
      0.012,
      0.177,
      0.012,
      metal,
      basket,
    ).rotation.x = -0.844;
  }
  box(0, 0.281, -0.128, 0.442, 0.021, 0.021, charcoal, basket, 0.008);
  const held = group(0, 0, 0, overlay);
  const ray = new T.Raycaster();
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6, 2000 / w));
    renderer.setSize(w, h, false);
    for (const cam of [camera, hands]) {
      cam.aspect = w / h;
      cam.fov = cam === hands ? 55 : Math.max(52, Math.min(79, 61 / (w / h)));
      cam.updateProjectionMatrix();
    }
  }
  resize();
  addEventListener("resize", resize);
  // Merge the handle and lattice as one rigid basket, independent of its contents.
  basket.updateMatrixWorld(true);
  const components = new Map();
  for (const child of [...basket.children]) {
    const g = child.geometry.index
      ? child.geometry.toNonIndexed()
      : child.geometry.clone();
    g.applyMatrix4(child.matrix);
    if (!components.has(child.material)) components.set(child.material, []);
    components.get(child.material).push(g);
    basket.remove(child);
  }
  for (const [color, parts] of components) {
    mesh(mergeGeometries(parts), color, 0, 0, 0, basket);
    parts.forEach((g) => g.dispose());
  }
  renderer.autoClear = false;
  return {
    displays,
    renderer,
    world,
    overlay,
    camera,
    hands,
    loaves,
    basket,
    held,
    ray,
    resize,
  };
}
