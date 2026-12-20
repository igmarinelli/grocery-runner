import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const pine = 0x124b39,
  cream = 0xffefcf,
  iron = 0x203535,
  oak = 0xae673c,
  honey = 0xeaa455,
  tomato = 0xd43727,
  mint = 0x86c993;
const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(1440, 900);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
document.body.appendChild(renderer.domElement);
let world, cam, seed;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function group(x = 0, y = 0, z = 0, p = world) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(g, c, x, y, z, p = world) {
  const m = new T.Mesh(
    g,
    c.isMaterial
      ? c
      : new T.MeshStandardMaterial({
          color: c,
          roughness: 0.78,
          flatShading: true,
        }),
  );
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function box(x, y, z, w, h, d, c, p, r = 0) {
  return mesh(
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
    p,
  );
}
function oval(x, y, z, w, h, d, c, p) {
  const m = mesh(new T.SphereGeometry(1, 16, 12), c, x, y, z, p);
  m.scale.set(w, h, d);
  return m;
}
function cyl(x, y, z, r, h, c, p, b = r) {
  return mesh(new T.CylinderGeometry(r, b, h, 24), c, x, y, z, p);
}
function print(t, x, y, z, w, h, bg, fg = cream, p) {
  const el = document.createElement("canvas");
  el.width = Math.round((200 * w) / h);
  el.height = 200;
  const ctx = el.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, el.width, 200);
  ctx.font = "900 130px DM, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fg;
  ctx.fillText(t, el.width / 2, 104, el.width * 0.89);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const m = mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
    x,
    y,
    z,
    p,
  );
  m.castShadow = false;
  return m;
}
function sign(t, x, y, z, w, c = "#15513b", p) {
  box(x, y, z, w + 0.08, 0.79, 0.11, oak, p);
  print(t, x, y, z + 0.061, w, 0.71, c, "#fff6dc", p);
  for (const i of [-1, 1])
    box(x + i * w * 0.38, (y + 5.9) / 2, z, 0.028, 5.9 - y, 0.028, iron, p);
}
function room(home = false) {
  box(0, -0.11, 0, 36, 0.2, 28, home ? oak : 0xcebc9e);
  for (let i = -12; i < 12; i++) {
    box(i * 1.5, 0, 0, 0.009, 0.005, 27, 0xa18e77);
    box(0, 0, i * 1.5, 36, 0.005, 0.009, 0xa18e77);
  }
  box(0, 3, -7, 36, 6, 0.2, home ? 0xf2cc9c : 0xe1d1af);
  box(0, 3.8, -6.85, 36, 1.5, 0.1, home ? cream : pine);
  for (let i = -6; i <= 9; i += 3) {
    box(0, 5.4, i, 34, 0.21, 0.16, iron);
    for (let j = -12; j <= 12; j += 4) {
      box(j, 5.28, i, 0.1, 0.15, 26, iron);
      box(
        j,
        5,
        i,
        0.23,
        0.1,
        2.4,
        new T.MeshBasicMaterial({ color: 0xfff9df }),
      );
    }
  }
  box(0, 6, 0, 36, 0.1, 27, 0xe5cc9e);
}
function rack(x, z, w = 4, p = world, food = false) {
  const g = group(x, 0, z, p);
  box(0, 1.13, -0.39, w, 2.26, 0.12, iron, g);
  for (let i = 0; i < 5; i++) {
    const y = 0.18 + i * 0.435;
    box(0, y, 0, w, 0.09, 0.86, oak, g);
    for (let j = 0; j < w - 0.18; j += 0.245) {
      const u = j - w / 2 + 0.18;
      if (food) loaf(u, y + 0.19, 0.14, g, 0.28);
      else {
        const c = [0xc04632, 0xd78c25, 0xf6c759, 0x40755d, 0x529899, 0xd9d3a6][
          Math.floor(j + i * 1.25) % 6
        ];
        box(u, y + 0.215, 0.15, 0.22, 0.33, 0.34, c, g);
        box(u, y + 0.24, 0.326, 0.18, 0.11, 0.015, cream, g);
        oval(u, y + 0.22, 0.337, 0.048, 0.045, 0.009, c, g);
      }
      if (Math.round(j / 0.245) % 3 === 0)
        box(u, y, 0.44, 0.17, 0.066, 0.02, cream, g);
    }
  }
}
function fruit(x, y, z, c, p, sz = 1) {
  const g = group(x, y, z, p);
  g.scale.setScalar(sz);
  g.rotation.y = rand() * 6;
  oval(0, 0, 0, 0.143, 0.137, 0.14, c, g);
  cyl(0, 0.134, 0, 0.009, 0.077, 0x552d1c, g).rotation.z = 0.22;
  oval(0.048, 0.151, 0, 0.062, 0.015, 0.029, 0x628934, g).rotation.z = 0.41;
}
function bin(x, z, c, name, p = world) {
  const g = group(x, 0, z, p);
  box(0, 0.46, 0, 2.36, 0.91, 1.74, oak, g);
  for (let i = 0; i < 4; i++)
    box(
      0,
      0.15 + i * 0.244,
      0,
      2.41,
      0.2,
      1.79,
      i % 2 ? 0xa35a30 : 0xbd7441,
      g,
    );
  for (let i of [-1, 1]) box(i * 1.16, 0.54, 0, 0.11, 1.09, 1.86, 0x73432a, g);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 5; j++)
      fruit((i - 3) * 0.307, 0.98 + rand() * 0.05, (j - 2) * 0.319, c, g, 1.1);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++)
      fruit(
        (i - 2.5) * 0.303,
        1.22 + rand() * 0.033,
        (j - 1) * 0.321,
        c,
        g,
        1.13,
      );
  box(0, 0.78, 0.935, 1.75, 0.39, 0.04, iron, g);
  print(name, 0, 0.78, 0.964, 1.68, 0.35, "#193d32", "#fff4cf", g);
}
function loaf(x, y, z, p, sz = 1, long = false) {
  const g = group(x, y, z, p);
  g.scale.setScalar(sz);
  oval(0, 0, 0, long ? 0.69 : 0.47, 0.26, 0.38, 0xc9792e, g);
  for (let i = -1; i <= 1; i++)
    oval(i * 0.173, 0.13, 0.138, 0.049, 0.142, 0.248, 0xffcf77, g).rotation.z =
      -0.42;
  box(0, -0.135, 0, long ? 1.26 : 0.9, 0.15, 0.75, 0xa25a29, g, 0.06);
  return g;
}
function person(x, y, z, role, p = world) {
  const g = group(x, y, z, p),
    wife = role === "wife",
    man = role === "husband",
    counter = role === "butcher",
    skin = wife || man ? 0xf9b48c : counter ? 0x77412c : 0x8c4c35,
    hair = wife || man ? 0x46291e : 0x301f1d,
    shirt = man ? 0x958963 : wife ? 0x1d3153 : counter ? cream : 0x6ab59e;
  for (let i of [-1, 1]) {
    box(i * 0.19, 0.46, 0, 0.27, 0.87, 0.35, iron, g, 0.11);
    const a = group(i * 0.46, 1.44, 0.02, g);
    a.rotation.z = i * 0.22;
    a.rotation.x = -0.58;
    cyl(0, -0.19, 0, 0.146, 0.4, shirt, a);
    cyl(0, -0.46, 0, 0.117, 0.26, skin, a);
    oval(0, -0.62, 0, 0.125, 0.15, 0.122, skin, a);
  }
  box(0, 1.18, 0, 0.89, 0.83, 0.5, shirt, g, 0.19);
  if (wife || man) {
    box(0, 1.21, 0.244, 0.33, 0.788, 0.018, man ? 0x9cbee2 : cream, g);
    for (let i of [-1, 1])
      box(i * 0.19, 1.2, 0.244, 0.04, 0.77, 0.038, shirt, g);
    for (let i = 0; i < 4; i++)
      oval(
        0.116,
        1.48 - i * 0.168,
        0.263,
        0.015,
        0.015,
        0.01,
        man ? cream : iron,
        g,
      );
  } else {
    box(0, 1.16, 0.233, 0.67, 0.81, 0.09, pine, g, 0.04);
    for (let i of [-1, 1]) box(0.25 * i, 1.53, 0.21, 0.074, 0.2, 0.08, pine, g);
    print(
      counter ? "LEON" : "JOY",
      0.128,
      1.398,
      0.285,
      0.28,
      0.1,
      "#ffecb3",
      "#144339",
      g,
    );
  }
  cyl(0, 1.61, 0, 0.17, 0.33, skin, g);
  oval(0, 1.994, 0, 0.41, 0.464, 0.395, skin, g);
  oval(0, 2.205, -0.068, 0.45, 0.34, 0.416, hair, g);
  if (counter) {
    cyl(0, 2.358, 0, 0.403, 0.245, pine, g, 0.44);
    oval(0, 2.244, 0.263, 0.43, 0.046, 0.33, pine, g);
    oval(0, 1.78, 0.103, 0.371, 0.282, 0.312, hair, g);
  } else if (wife) {
    box(0, 1.872, -0.199, 0.97, 1.257, 0.52, hair, g, 0.24);
    for (let i of [-1, 1]) {
      oval(i * 0.243, 2.293, 0.062, 0.243, 0.195, 0.303, hair, g).rotation.z =
        i * -0.622;
      oval(i * 0.409, 1.941, -0.035, 0.092, 0.424, 0.255, hair, g);
      mesh(
        new T.TorusGeometry(0.144, 0.012, 8, 36),
        0x926234,
        i * 0.168,
        1.991,
        0.416,
        g,
      );
    }
    box(0, 2.012, 0.415, 0.066, 0.017, 0.017, 0x966230, g);
    oval(-0.422, 1.604, 0.133, 0.093, 0.421, 0.172, hair, g).rotation.z =
      -0.131;
  } else if (man) {
    for (let i = 0; i < 5; i++)
      oval(
        -0.33 + i * 0.15,
        2.321 + 0.049 * Math.sin(i),
        0.046,
        0.137,
        0.203,
        0.286,
        hair,
        g,
      ).rotation.z = 0.753;
    oval(0.071, 2.399, 0.109, 0.424, 0.132, 0.232, hair, g).rotation.z = 0.199;
  } else {
    for (let i = 0; i < 12; i++)
      oval(
        Math.sin(i * 1.11) * 0.349,
        2.193 + Math.cos(i * 1.11) * 0.29,
        -0.162,
        0.237,
        0.245,
        0.224,
        hair,
        g,
      );
    if (!wife) oval(0.27, 2.564, -0.05, 0.27, 0.258, 0.267, hair, g);
  }
  for (let i of [-1, 1]) {
    oval(i * 0.392, 1.963, 0, 0.08, 0.102, 0.069, skin, g);
    if (!counter && !man)
      oval(i * 0.416, 1.864, 0.047, 0.044, 0.059, 0.044, 0xf7b849, g);
    oval(i * 0.158, 1.999, 0.362, 0.033, 0.052, 0.025, 0x1f1815, g);
    oval(i * 0.158, 2.099, 0.345, 0.081, 0.017, 0.024, hair, g).rotation.z =
      i * (wife ? 0.26 : -0.1);
  }
  oval(0, 1.923, 0.388, 0.058, 0.043, 0.052, skin, g);
  const smile = mesh(
    new T.TorusGeometry(0.098, 0.014, 7, 18, 1.98),
    wife ? 0x712a21 : cream,
    0,
    1.881,
    0.422,
    g,
  );
  smile.rotation.z = role === "wife" && p.userData.wrong ? 0.55 : 3.72;
  if (wife && p.userData.wrong) smile.position.y = 1.744;
  return g;
}
function basket(x, y, z, rot = 0.1) {
  const g = group(x, y, z);
  g.rotation.y = rot;
  box(0, 0, 0, 1.4, 0.07, 0.85, pine, g);
  for (let i of [-1, 1]) {
    box(i * 0.67, 0.29, 0, 0.065, 0.58, 0.85, pine, g);
    for (let j = -6; j <= 6; j++)
      box(j * 0.105, 0.305, i * 0.394, 0.055, 0.61, 0.05, pine, g);
    box(0, 0.59, i * 0.402, 1.39, 0.102, 0.08, pine, g);
    box(0.65 * i, 0.81, 0, 0.049, 0.54, 0.055, iron, g);
  }
  box(0, 1.08, 0, 1.35, 0.055, 0.055, iron, g);
  fruit(-0.412, 0.521, 0.164, tomato, g);
  loaf(0.161, 0.513, 0, g, 0.82);
}
function tower() {
  const g = group(-2.87, 0, -2.61);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      box(0.72 * i, 1.68, 0.72 * j, 0.101, 3.36, 0.101, iron, g);
  cyl(0, 3.789, 0, 1.24, 1.73, oak, g);
  for (let i = 0; i < 4; i++) cyl(0, 3.02 + i * 0.51, 0, 1.262, 0.055, iron, g);
  cyl(0, 4.994, 0, 0.08, 0.711, 0x346555, g, 1.47);
  print("HOLY FOODS", 0, 3.794, 1.272, 2.6, 0.59, "#14523c", "#fff2c7", g);
}
function opening(close) {
  rack(-5, -5.7, 9);
  rack(4, -5.7, 9);
  tower();
  sign("PRODUCE", 2, 3.6, -2, 3.86);
  if (close) {
    for (let i = -1; i <= 1; i++)
      bin(
        i * 2.52,
        1,
        [0x97be3c, tomato, 0xe5b834][i + 1],
        ["GRANNY SMITH", "FUJI   $2.49", "GOLDEN"][i + 1],
      );
    view(0.2, 2.21, 6.14, 0, 1.04, 1, 50);
  } else {
    for (let i = 0; i < 3; i++) {
      bin(
        -2.599,
        3 - i * 2.12,
        [tomato, 0xf59816, 0x8faf25][i],
        ["FUJI", "CITRUS", "PEARS"][i],
      );
      bin(
        2.84,
        3 - i * 2.12,
        [0x9cae32, 0xefaa19, tomato][i],
        ["LIMES", "LEMONS", "APPLES"][i],
      );
    }
    person(0.52, 0, -1, "cashier").rotation.y = -0.61;
    for (let j = 0; j < 3; j++)
      for (let i of [-1, 1]) {
        const m = box(
          0.34 * i + (j === 0 ? -0.44 : j === 1 ? 0.632 : 0),
          0.013,
          4 - j * 1.27,
          0.77,
          0.01,
          0.141,
          new T.MeshBasicMaterial({
            color: 0xffec9c,
            transparent: true,
            opacity: 0.93 - 0.3 * j,
          }),
        );
        m.rotation.y = -i * 0.5;
      }
    view(0.4, 1.85, 7.88, 0, 1.86, -1, 57);
  }
}
function meat() {
  rack(-4, -5, 7);
  rack(4, -5, 7);
  sign("BUTCHER", 0, 3.43, -1.28, 4.18, "#8e3927");
  person(0, 0, 0, "butcher");
  box(0, 0.491, 1, 9, 0.98, 1.2, iron);
  box(0, 1, 1, 9, 0.08, 1.35, cream);
  for (let i = -3; i <= 3; i++) {
    box(i * 1.32, 1.073, 1, 1.235, 0.066, 1.01, iron);
    for (let j = 0; j < 3; j++) {
      oval(
        i * 1.32 + 0.066,
        1.148,
        0.663 + j * 0.33,
        0.497,
        0.08,
        0.176,
        0xffb799,
      );
      oval(i * 1.32, 1.177, 0.663 + j * 0.33, 0.446, 0.09, 0.151, 0xb73634);
    }
  }
  for (let i = -1; i <= 1; i++)
    print(
      ["RIBEYE", "TENDERLOIN", "TOP SIRLOIN"][i + 1],
      1.32 * i,
      0.851,
      1.61,
      1.19,
      0.25,
      "#173937",
      "#ffebbb",
    );
  view(-0.35, 1.813, 4.38, 0, 1.77, 0, 46);
}
function frozen() {
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.65;
    rack(x, -1, 1.63);
    box(x - 0.8, 1.41, -0.49, 0.082, 2.81, 0.1, iron);
    box(x, 2.45, -0.427, 1.59, 0.281, 0.11, 0xacddd9);
    const g = group(x - 0.77, 0, -0.39);
    if (i === 0) g.rotation.y = -1.16;
    box(
      0.744,
      1.296,
      0,
      1.49,
      2.481,
      0.071,
      new T.MeshStandardMaterial({
        color: 0x74d1e9,
        transparent: true,
        opacity: 0.28,
      }),
      g,
    ).castShadow = false;
    box(1.411, 1.16, 0.111, 0.063, 0.87, 0.101, iron, g);
  }
  sign("FROZEN", 0, 3.23, -0.81, 3.388, "#276179");
  oval(0, 0.014, 1.751, 1.83, 0.012, 0.834, 0x91c5cb);
  cyl(1.51, 0.44, 1.8, 0.084, 0.88, 0xffaa12, world, 0.365);
  cyl(1.51, 0.5, 1.8, 0.16, 0.149, cream, world, 0.21);
  box(1.51, 0.055, 1.8, 0.808, 0.11, 0.808, 0xf6aa17);
  fruit(-0.537, 0.18, 2.377, tomato, world, 1.28);
  basket(-1.32, 0.08, 1.563, -0.51);
  view(2.67, 1.674, 5.331, 0, 1.39, 0.387, 49);
}
function bakery() {
  rack(-5, -4, 9);
  rack(5, -4, 9);
  sign("BAKERY", 0, 3.103, -0.775, 3.58, "#86442b");
  for (let j = -1; j <= 1; j++) {
    box(j * 2.16, 0.6, 0.351, 2.112, 1.21, 1.887, oak);
    for (let i = 0; i < 3; i++) {
      box(j * 2.16, 1.166 + i * 0.28, 1 - i * 0.631, 2.112, 0.3, 0.632, honey);
      for (let k of [-1, 1])
        loaf(
          j * 2.16 + 0.511 * k,
          1.511 + i * 0.28,
          1 - i * 0.631,
          world,
          j === -1 ? 0.69 : 1,
          j === -1,
        );
    }
    print(
      ["ITALIAN", "SOURDOUGH", "RYE"][j + 1],
      j * 2.16,
      1.093,
      1.355,
      1.732,
      0.394,
      "#492d20",
      "#fff3ca",
    );
  }
  view(-0.1, 2.02, 6.06, 0, 1.87, 0, 46);
}
function checkout() {
  rack(0, -5, 11);
  for (let i = -2; i < 3; i++) {
    const x = i * 3.1;
    box(x, 0.502, 0.45, 1.56, 1, 3.63, pine);
    box(x, 1.05, 0.45, 1.61, 0.12, 3.64, iron);
    box(x - 0.61, 2, -0.91, 0.083, 3.3, 0.09, iron);
    sign(
      i === 2 ? "CLOSED" : String(i + 3),
      x - 0.61,
      3.23,
      -0.91,
      i === 2 ? 2 : 1.04,
      i === 2 ? "#b03a2d" : "#15513b",
    );
    box(x + 0.172, 1.391, -0.77, 0.76, 0.565, 0.1, 0x181d22);
    print(
      "$48.26",
      x + 0.172,
      1.391,
      -0.711,
      0.676,
      0.29,
      "#142d27",
      "#b9ef93",
    );
  }
  person(1.44, 0, 0, "cashier");
  basket(-0.46, 1.129, 1.1, -0.28);
  view(-0.63, 1.89, 5.51, 0.829, 1.74, 0.34, 47);
}
function home(wrong) {
  for (let i = -4; i < 5; i++) {
    box(i * 1.32, 1, -2, 1.3, 1.62, 1.03, 0x567763);
    box(i * 1.32, 1.842, -2, 1.32, 0.134, 1.116, cream);
    if (Math.abs(i) > 1) {
      box(i * 1.32, 3.376, -2, 1.302, 1.516, 0.853, oak);
      box(i * 1.32, 3.376, -1.567, 1.16, 1.372, 0.05, honey);
    }
  }
  box(0, 3.1, -2.795, 3.93, 2.413, 0.24, cream);
  for (let i of [-1, 1])
    box(
      i * 0.954,
      3.1,
      -2.651,
      1.807,
      2.25,
      0.04,
      new T.MeshBasicMaterial({ color: 0xffe6b6 }),
    );
  for (let i of [-1, 1]) {
    cyl(i * 2.22, 4.5, 0.21, 0.023, 3.18, iron);
    cyl(i * 2.22, 2.91, 0.21, 0.169, 0.453, 0xc66628, world, 0.54);
    oval(
      i * 2.22,
      2.71,
      0.21,
      0.17,
      0.14,
      0.17,
      new T.MeshBasicMaterial({ color: 0xffefa8 }),
    );
  }
  world.userData.wrong = wrong;
  const g = person(0.54, 0, 0, "wife");
  g.rotation.y = -0.36;
  g.position.y = 0.35;
  const h = person(-0.991, 0.456, -0.193, "husband");
  h.rotation.y = 0.677;
  box(0, 0.577, 1.32, 10, 1.154, 1.463, oak);
  box(0, 1.148, 1.32, 10, 0.122, 1.57, 0xffd697);
  basket(-1.636, 1.209, 1.34, 0.235);
  loaf(0.321, 1.529, 0.924, world, 1, wrong);
  print(
    wrong ? "ITALIAN" : "SOURDOUGH",
    0.32,
    1.439,
    1.312,
    0.741,
    0.16,
    "#85361f",
    "#fff0cb",
  );
  fruit(1.24, 1.39, 1.384, tomato, world, 1.34);
  cyl(1.97, 1.57, 1.08, 0.22, 0.72, 0x438f85);
  for (let i = 0; i < 7; i++) {
    const a = group(1.97, 1.85, 1.08);
    a.rotation.z = (i - 3) * 0.173;
    cyl(0, 0.345, 0, 0.014, 0.698, pine, a);
    oval(
      0,
      0.7,
      rand() * 0.154,
      0.144,
      0.146,
      0.154,
      [tomato, 0xffc948, cream][i % 3],
      a,
    );
  }
  view(-0.14, 2.37, 4.98, 0, 2.009, 0.53, 40);
}
function view(x, y, z, u, v, w, fov) {
  cam = new T.PerspectiveCamera(fov, 1.6, 0.04, 55);
  cam.position.set(x, y, z);
  cam.lookAt(u, v, w);
}
window.draw = (i) => {
  seed = 28;
  world = new T.Scene();
  world.background = new T.Color(0xfdeabe);
  world.fog = new T.FogExp2(0xffe4bd, 0.032);
  world.add(new T.HemisphereLight(0xfff8ef, 0xffdeb7, 1.66));
  const light = new T.DirectionalLight(0xffefcf, 2.13);
  light.position.set(-4, 5, 3);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, {
    left: -8,
    right: 8,
    top: 8,
    bottom: -8,
    near: 0.01,
    far: 22,
  });
  light.shadow.normalBias = 0.014;
  world.add(light);
  room(i > 5);
  [
    () => opening(false),
    () => opening(true),
    meat,
    frozen,
    bakery,
    checkout,
    () => home(false),
    () => home(true),
  ][i]();
  renderer.render(world, cam);
  const data = renderer.domElement.toDataURL("image/webp", 0.92);
  world.traverse((m) => {
    m.geometry?.dispose();
    m.material?.map?.dispose();
    m.material?.dispose();
  });
  light.shadow.dispose();
  return data;
};
