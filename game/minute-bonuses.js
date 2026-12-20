import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { counters, free } from "./market-data.js";
import { restockSpot } from "./aisles.js";

const racks = counters
  .filter((s) => s.kind === "box" || s.kind === "can")
  .sort((a, b) => a.z - b.z || a.x - b.x);
const aisles = racks.flatMap((rack, i) => {
  const left = racks[i - 1];
  return left?.z === rack.z ? [[(left.x + rack.x) / 2, rack.z]] : [];
});
const pickupRadius = 0.59;
export function minuteLocations(wet, random = Math.random) {
  const count = random() < 0.25 ? 2 : 1;
  const spots = [];
  const candidates = [...aisles];
  while (spots.length < count && candidates.length) {
    const [[x, end]] = candidates.splice(
      Math.floor(random() * candidates.length),
      1,
    );
    const z = end - 1.6 - random() * 4.55;
    if (Math.hypot(x - restockSpot.x, z - restockSpot.z) < 2.5) continue;
    if (wet && Math.hypot(x - wet[0], z - wet[1]) < 3.6) continue;
    if (spots.some(([a, b]) => Math.hypot(x - a, z - b) < 7)) continue;
    if (
      ![-pickupRadius, pickupRadius].every((dx) =>
        [-pickupRadius, pickupRadius].every((dz) => free(x + dx, z + dz)),
      )
    )
      continue;
    spots.push([x, z]);
  }
  return spots;
}

function dial(paint) {
  const map = paint(512, 512, (c) => {
    c.translate(256, 256);
    const enamel = c.createRadialGradient(-100, -165, 20, 0, 0, 280);
    enamel.addColorStop(0, "#18604b");
    enamel.addColorStop(0.64, "#0a332a");
    enamel.addColorStop(1, "#051d19");
    c.fillStyle = enamel;
    c.fillRect(-256, -256, 512, 512);
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      c.fillStyle = major ? "#fbe796" : "#73a68b";
      c.fillRect(major ? -5 : -2, -240, major ? 10 : 4, major ? 27 : 13);
      c.rotate(Math.PI / 30);
    }
    c.textAlign = "center";
    c.font = "italic 800 272px Race, sans-serif";
    c.fillStyle = "#021813";
    c.fillText("+1", -1, 67, 326);
    const lime = c.createLinearGradient(0, -155, 0, 70);
    lime.addColorStop(0, "#fffbb0");
    lime.addColorStop(0.58, "#dbff38");
    lime.addColorStop(1, "#a4e329");
    c.fillStyle = lime;
    c.fillText("+1", -5, 56, 326);
    c.font = "italic 800 100px Race, sans-serif";
    c.fillStyle = "#fff6cf";
    c.fillText("MIN", 0, 155, 204);
  });
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}

function stopwatch(paint) {
  const model = new T.Group();
  const gold = new T.MeshStandardMaterial({
    color: 0xffbd36,
    metalness: 0.61,
    roughness: 0.22,
    emissive: 0x532500,
  });
  const dark = new T.MeshStandardMaterial({
    color: 0x143127,
    metalness: 0.38,
    roughness: 0.33,
  });
  const trim = new T.MeshBasicMaterial({ color: 0xf3ff73, toneMapped: false });
  const face = dial(paint);
  const goldParts = [],
    darkParts = [],
    edges = [];
  const cylinder = (r, h) => new T.CylinderGeometry(r, r, h, 56);
  goldParts.push(cylinder(0.219, 0.062).rotateX(Math.PI / 2));
  darkParts.push(cylinder(0.222, 0.036).rotateX(Math.PI / 2));
  for (let i = 0; i < 56; i++) {
    goldParts.push(
      new T.BoxGeometry(0.012, 0.008, 0.032)
        .translate(0, 0.222, 0)
        .rotateZ((Math.PI * i) / 28),
    );
  }
  for (const s of [-1, 1]) {
    goldParts.push(
      new T.TorusGeometry(0.205, 0.014, 10, 64).translate(0, 0, 0.03 * s),
    );
    edges.push(
      new T.TorusGeometry(0.19, 0.004, 6, 64).translate(0, 0, 0.037 * s),
    );
    const label = new T.Mesh(new T.CircleGeometry(0.19, 64), face);
    label.rotation.y = s > 0 ? 0 : Math.PI;
    label.position.z = s * 0.036;
    model.add(label);
  }
  // Stopwatch crown and two offset pushers.
  for (const angle of [0, 0.71, -0.71]) {
    darkParts.push(cylinder(0.02, 0.044).translate(0, 0.232, 0).rotateZ(angle));
    goldParts.push(
      cylinder(angle ? 0.032 : 0.041, 0.022)
        .translate(0, 0.255, 0)
        .rotateZ(angle),
    );
  }
  for (const [parts, material] of [
    [goldParts, gold],
    [darkParts, dark],
    [edges, trim],
  ]) {
    const geometry = mergeGeometries(parts);
    model.add(new T.Mesh(geometry, material));
    for (const g of parts) g.dispose();
  }
  return model;
}

export function makeMinuteBonuses({ world, paint, shade }) {
  const model = stopwatch(paint);
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  const entries = [model, model.clone()].map((coin) => {
    const stand = new T.Group();
    stand.name = "Extra minute";
    stand.visible = false;
    stand.add(coin);
    shade(0, 0.012, 0, 0.76, 0.58, stand);
    world.add(stand);
    return { stand, coin };
  });
  let elapsed = 0;
  function reset(wet) {
    elapsed = 0;
    const spots = minuteLocations(wet);
    entries.forEach(({ stand, coin }, i) => {
      stand.visible = !!spots[i];
      if (!stand.visible) return;
      stand.position.set(spots[i][0], 0, spots[i][1]);
      coin.position.y = 1.16;
      coin.rotation.set(0, 0, 0);
    });
  }
  function update(dt, x, z, nextX, nextZ) {
    elapsed += dt;
    const dx = nextX - x,
      dz = nextZ - z;
    let collected = false;
    for (const [index, { stand, coin }] of entries.entries()) {
      if (!stand.visible) continue;
      if (!reduced?.matches) {
        const t = elapsed * 1.52 + index * 0.91;
        coin.rotation.set(
          -0.085,
          t - 0.32 * Math.sin(2 * t),
          0.054 * Math.sin(t),
          "YXZ",
        );
        coin.position.y = 1.16 + 0.065 * Math.sin(t * 1.84);
      }
      // Sweep actual movement only, so a fast frame cannot tunnel through
      // the badge. Contact removes its model and shadow together.
      if (!dx && !dz) continue;
      const u = stand.position.x - x,
        v = stand.position.z - z;
      const f = T.MathUtils.clamp(
        (dx * u + dz * v) / (dx * dx + dz * dz),
        0,
        1,
      );
      if (Math.hypot(u - dx * f, v - dz * f) > pickupRadius) continue;
      stand.visible = false;
      collected = true;
    }
    return collected;
  }
  return {
    reset,
    update,
    get locations() {
      return entries
        .filter((e) => e.stand.visible)
        .map(({ stand }) => [stand.position.x, stand.position.z]);
    },
  };
}
