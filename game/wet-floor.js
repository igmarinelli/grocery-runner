import * as T from "three";
import { counters } from "./market-data.js";

export const warning = "Hey! Slow down, I just mopped that floor!";
const locations = counters.filter((s) =>
  ["frozen", "fish", "carton", "chiller"].includes(s.kind),
);
const length = 1.18,
  depth = 0.71;

// The visible outline and the contact test share the same irregular edge.
function edge(a) {
  return (
    1 +
    0.08 * Math.sin(3 * a + 0.7) +
    0.035 * Math.cos(8 * a) +
    0.027 * Math.sin(15 * a - 0.4)
  );
}
export function makeWetZone(random = Math.random) {
  let station, center, cos, sin, penalized;
  function reset() {
    const available = locations.filter((s) => s !== station);
    station = available[Math.floor(random() * available.length)];
    // Offset the freezer patch from the fish island opposite it.
    const u = (station.kind === "frozen" ? -1.11 : 0) + (random() - 0.5) * 0.32;
    center = station.at(u, 1.94);
    cos = Math.cos(station.angle);
    sin = Math.sin(station.angle);
    penalized = false;
  }
  function step(x, z, toX, toZ, running) {
    const dx = toX - x,
      dz = toZ - z;
    if (!dx && !dz) return false;
    // Subsample fast frames so one stride across the edge still counts.
    const n = Math.ceil(Math.hypot(dx, dz) / 0.055);
    let charge = false;
    for (let i = 1; i <= n; i++) {
      const u = x + (dx * i) / n - center[0],
        v = z + (dz * i) / n - center[1];
      const a = (u * cos - v * sin) / length,
        b = (u * sin + v * cos) / depth;
      const r = Math.hypot(a, b);
      if (r > 1.3) {
        penalized = false;
        continue;
      }
      const boundary = edge(Math.atan2(b, a));
      if (r > boundary + 0.08) penalized = false;
      else if (r <= boundary && running && !penalized)
        charge = penalized = true;
    }
    return charge;
  }
  return {
    reset,
    step,
    get station() {
      return station;
    },
    get center() {
      return center;
    },
  };
}

function puddle() {
  const ring = [];
  for (let i = 0; i < 144; i++) {
    const a = (2 * Math.PI * i) / 144;
    ring.push(
      new T.Vector2(
        length * Math.cos(a) * edge(a),
        -depth * Math.sin(a) * edge(a),
      ),
    );
  }
  return new T.ShapeGeometry(new T.Shape(ring)).rotateX(-Math.PI / 2);
}

function caution(paint) {
  const map = paint(320, 512, (c) => {
    c.fillStyle = "#ffcc0c";
    c.fillRect(0, 0, 320, 512);
    c.fillStyle = "#182824";
    c.fillRect(0, 0, 320, 82);
    c.textAlign = "center";
    c.font = "900 53px DM, sans-serif";
    c.fillStyle = "#ffdc26";
    c.fillText("CAUTION", 160, 60);
    c.fillStyle = c.strokeStyle = "#162421";
    c.lineJoin = c.lineCap = "round";
    function stroke(width, ...path) {
      c.lineWidth = width;
      c.beginPath();
      for (const [x, y] of path) c.lineTo(x, y);
      c.stroke();
    }
    stroke(12, [160, 111], [291, 334], [29, 334], [160, 111]);
    c.beginPath();
    c.arc(130, 216, 17, 0, 7);
    c.fill();
    stroke(22, [142, 245], [166, 273], [198, 250], [228, 277]);
    stroke(16, [162, 265], [105, 255], [86, 276]);
    stroke(17, [165, 273], [206, 293], [165, 303]);
    stroke(8, [80, 312], [124, 312]);
    c.font = "900 57px DM, sans-serif";
    c.fillText("WET", 160, 402);
    c.fillText("FLOOR", 160, 465);
    c.fillRect(0, 491, 320, 21);
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.43 });
}

export function makeWetFloor({ world, group, mesh, box, paint }) {
  const zone = makeWetZone();
  const patch = group(0, 0, 0, world);
  patch.name = "Freshly mopped floor";
  patch.visible = false;
  const water = new T.MeshPhysicalMaterial({
    roughness: 0.055,
    clearcoat: 1,
    clearcoatRoughness: 0.035,
    color: 0x688d9b,
    metalness: 0.18,
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
    envMapIntensity: 1.75,
  });
  mesh(puddle(), water, 0, 0.006, 0, patch);
  // Long broken reflections from the overhead strip lights and a scattering
  // of small droplets break up the surface, even from low viewing angles.
  const glint = new T.MeshBasicMaterial({
    color: 0xe9fdff,
    transparent: true,
    opacity: 0.51,
    depthWrite: false,
  });
  const disc = new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  for (const [x, z, w, h] of [
    [-0.31, -0.42, 0.25, 0.012],
    [0.07, -0.42, 0.102, 0.008],
    [0.51, 0.19, 0.345, 0.015],
    [-0.65, 0.27, 0.15, 0.009],
    [-0.47, 0.31, 0.069, 0.006],
    [0.58, 0.24, 0.135, 0.006],
  ]) {
    const m = mesh(disc, glint, x, 0.009, z, patch);
    m.scale.set(w, 1, h);
    m.renderOrder = 1;
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = edge(a) + 0.045 + (i % 3) * 0.035;
    const m = mesh(
      disc,
      water,
      length * Math.cos(a) * r,
      0.006,
      depth * Math.sin(a) * r,
      patch,
    );
    m.scale.set(0.019 + 0.008 * (i % 4), 1, 0.014 + 0.004 * (i % 5));
  }
  const sign = group(0, 0, 0, patch);
  for (const side of [-1, 1]) {
    const sidePanel = group(0, 0.27, -side * 0.042, sign);
    sidePanel.rotation.x = side * 0.157;
    box(0, 0, 0, 0.325, 0.538, 0.018, 0xfabe13, sidePanel, 0.008);
  }
  box(0, 0.531, 0, 0.34, 0.026, 0.041, 0xe39c0b, sign, 0.008);
  const label = mesh(
    new T.PlaneGeometry(0.294, 0.472),
    caution(paint),
    0,
    0.27,
    0.054,
    sign,
  );
  label.rotation.x = -0.157;
  function reset() {
    zone.reset();
    patch.visible = true;
    const { station: s, center } = zone;
    patch.position.set(center[0], 0, center[1]);
    patch.rotation.y = s.angle;
    const front = { frozen: 0.684, fish: 0.426, carton: 0.65, chiller: 0.617 }[
      s.kind
    ];
    const [signX, signZ] = s.at(
      (s.kind === "frozen" ? -1 : 1) * (s.width / 2 + 0.03),
      front + 0.102,
    );
    // The A-frame sits entirely inside the fixture's existing shoulder
    // clearance. It adds no collision volume or obstruction to the aisle.
    sign.position.set(
      (signX - center[0]) * Math.cos(s.angle) -
        (signZ - center[1]) * Math.sin(s.angle),
      0,
      front + 0.102 - 1.94,
    );
  }
  return {
    reset,
    step: zone.step,
    get station() {
      return zone.station;
    },
    get center() {
      return zone.center;
    },
  };
}
