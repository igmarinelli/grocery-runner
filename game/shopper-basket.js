import * as T from "three";
import { fixtures, perimeter } from "./market-data.js";

// A loaded basket sweeps a wider path than a shoulder while turning. Test
// against the fixture faces, keeping this extra space off the player's route.
export function basketClear(x, z) {
  const reach = 0.53;
  const [l, f, r, b] = perimeter;
  return (
    x >= l + reach &&
    z >= f + reach &&
    x <= r - reach &&
    z <= b - reach &&
    !fixtures.some(
      ([left, front, right, back]) =>
        x > left - reach &&
        z > front - reach &&
        x < right + reach &&
        z < back + reach,
    )
  );
}

// Pack the three baskets differently. Each row specifies a spot on the
// basket floor and the width, height, depth and facing of the space available.
const bags = [
  [
    ["2% milk", 0, 0.088, 0.128, 0.249, 0.127, 0],
    ["Sweet corn", -0.05, -0.022, 0.094, 0.148, 0.089, -1.7],
    ["Granny Smith", 0.049, -0.022, 0.096, 0.112, 0.089, 0.6],
    ["Fuji", -0.05, -0.117, 0.09, 0.115, 0.088, -0.4],
    ["Pear", 0.049, -0.117, 0.092, 0.14, 0.088, 0.7],
  ],
  [
    ["Orange juice", -0.04, 0.088, 0.112, 0.255, 0.119, 0.1],
    ["Brie", 0.053, 0.011, 0.078, 0.197, 0.169, Math.PI / 2],
    ["Croissant", 0, -0.116, 0.182, 0.129, 0.072, 0.15],
    ["Fuji", -0.047, -0.024, 0.1, 0.132, 0.096, 0.5],
  ],
  [
    ["Cereal", 0, 0.1, 0.184, 0.236, 0.099, 0],
    ["Coffee", 0.028, -0.011, 0.124, 0.188, 0.117, 1.56],
    ["Lemon", -0.051, -0.116, 0.088, 0.104, 0.078, 0],
    ["Orange", 0.048, -0.116, 0.091, 0.11, 0.08, 0.2],
  ],
];
const cube = new T.BoxGeometry();
const gripAxis = new T.Vector3(1, 0, 0);
export function shopperBasket({
  k,
  s,
  arm,
  skin,
  stock,
  mesh,
  oval,
  group,
  batch,
  paint,
}) {
  const grip = group(0, -0.566, 0.108, arm);
  grip.name = "Basket";
  // A folded grip around the same axis as the handle. These finger meshes
  // are merged into the sleeve's hand, so they turn with the wrist.
  oval(s * 0.011, -0.54, 0.106, 0.034, 0.045, 0.045, skin, arm);
  for (let i = 0; i < 4; i++) {
    const z = 0.106 + (i - 1.5) * 0.019;
    oval(s * 0.017, -0.564, z, 0.014, 0.028, 0.011, skin, arm).rotation.z =
      -s * 0.18;
    oval(0, -0.582, z, 0.023, 0.011, 0.011, skin, arm);
    oval(-s * 0.017, -0.571, z, 0.01, 0.015, 0.011, skin, arm).rotation.z =
      s * 0.31;
  }
  oval(-s * 0.019, -0.549, 0.124, 0.014, 0.032, 0.016, skin, arm).rotation.x =
    0.74;

  const resin = 0x07724e,
    edge = 0x12955f,
    steel = 0x9caeaa,
    rubber = 0x19312a;
  function bar(x, y, z, w, h, d, m) {
    const o = mesh(cube, m, x, y, z, grip);
    o.scale.set(w, h, d);
    return o;
  }
  const floor = -0.329;
  bar(0, floor - 0.006, 0, 0.207, 0.012, 0.33, resin);
  for (const sign of [-1, 1]) {
    for (let i = -7; i <= 7; i++)
      bar(
        sign * 0.106,
        -0.25,
        i * 0.022,
        0.008,
        0.163,
        0.012,
        resin,
      ).rotation.z = -sign * 0.044;
    for (let i = -4; i <= 4; i++)
      bar(
        i * 0.022,
        -0.25,
        sign * 0.166,
        0.011,
        0.163,
        0.008,
        resin,
      ).rotation.x = sign * 0.051;
    for (const y of [-0.322, -0.257, -0.176]) {
      const upper = y > -0.21;
      const w = upper ? 0.112 : 0.105,
        d = upper ? 0.172 : 0.166;
      bar(sign * w, y, 0, 0.013, 0.015, d * 2 + 0.01, edge);
      bar(0, y, sign * d, w * 2 + 0.01, 0.015, 0.013, edge);
    }
    const post = bar(0, -0.098, sign * 0.148, 0.011, 0.18, 0.011, steel);
    post.rotation.x = -sign * 0.34;
    bar(0, -0.007, sign * 0.093, 0.012, 0.014, 0.061, steel);
    const pivot = mesh(
      new T.CylinderGeometry(0.014, 0.014, 0.018, 12),
      rubber,
      0,
      -0.182,
      sign * 0.178,
      grip,
    );
    pivot.rotation.x = Math.PI / 2;
  }
  mesh(
    new T.CylinderGeometry(0.012, 0.012, 0.146, 16),
    rubber,
    0,
    0,
    0,
    grip,
  ).rotation.x = Math.PI / 2;
  const badge = paint(256, 60, (c, w, h) => {
    c.fillStyle = "#09533c";
    c.fillRect(0, 0, w, h);
    c.font = "bold 34px Georgia";
    c.textAlign = "center";
    c.fillStyle = "#fff6d8";
    c.fillText("HOLY FOODS", w / 2, 42, w - 18);
  });
  mesh(
    new T.PlaneGeometry(0.176, 0.042),
    new T.MeshStandardMaterial({ map: badge }),
    s * 0.116,
    -0.252,
    0,
    grip,
  ).rotation.y = (s * Math.PI) / 2;
  batch(grip);
  // Clones share shelf textures and geometry, but never borrow an actual
  // stock slot, hit target or highlight.
  const bounds = new T.Box3(),
    size = new T.Vector3(),
    center = new T.Vector3();
  for (const [name, x, z, w, h, d, yaw] of bags[k]) {
    const source = stock.units.find((o) => o.name === name);
    if (!source) continue;
    const item = source.model.clone();
    item.name = name;
    item.position.set(0, 0, 0);
    item.rotation.set(0, yaw, 0);
    bounds.setFromObject(item, true);
    bounds.getSize(size);
    bounds.getCenter(center);
    const fit = Math.min(w / size.x, h / size.y, d / size.z);
    item.scale.multiplyScalar(fit);
    item.position.set(
      x - fit * center.x,
      floor - fit * bounds.min.y,
      z - fit * center.z,
    );
    item.traverse((o) => {
      o.castShadow = false;
    });
    grip.add(item);
  }
  // Cancel shoulder rotation about the hand while letting the load lag
  // the gait. The grip stays firmly inside the palm, even during a turn.
  let swing = 0;
  const rock = new T.Quaternion();
  function carry(beat, dt) {
    arm.rotation.z = s * [0.19, 0.224, 0.205][k];
    arm.rotation.x = 0.133 + s * beat * 0.074;
    swing = T.MathUtils.damp(swing, s * beat * 0.043, 7, dt);
    grip.quaternion
      .copy(arm.quaternion)
      .invert()
      .multiply(rock.setFromAxisAngle(gripAxis, swing));
  }
  carry(0, 0);
  return carry;
}
