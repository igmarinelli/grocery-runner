import { entry, free } from "./market-data.js";

// Stops are paired browsing positions in the clear cross aisles. Last value
// is the direction to face while browsing.
const stops = [
  [19.25, 18.9, 19.25, 26.8, 1.57],
  [-7.3, 2.7, 7.4, 2.7, 3.14],
  [-19.58, 8.2, -19.58, 16.76, -1.57],
  [-11.2, 26.54, -4.13, 26.54, 3.14],
  [5.82, 14.18, 13.12, 14.18, 3.14],
  [-14.45, 14.41, -5.7, 14.41, 3.14],
];

// Upright body footprints in metres. Jumping only changes camera height.
export const clearance = 0.82;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Test the whole swept segment, including a grazing hit between frames.
// An overlap from a debug camera reposition may only move apart.
function blocker(p, dx, dz, others, gap = clearance) {
  const d2 = dx * dx + dz * dz;
  if (!d2) return;
  for (const q of others) {
    const x = q.x - p.x,
      z = q.z - p.z;
    const t = Math.min(1, (x * dx + z * dz) / d2);
    if (t > 0 && (x - t * dx) ** 2 + (z - t * dz) ** 2 < gap * gap) return q;
  }
}

function stepPlayer(p, dx, dz, open, others) {
  const q = blocker(p, dx, dz, others);
  if (q) {
    // Slide along the tangent only. A square-on impact stops the runner.
    const x = q.x - p.x,
      z = q.z - p.z;
    const inward = (x * dx + z * dz) / (x * x + z * z);
    dx -= inward * x;
    dz -= inward * z;
  }
  if (open(p.x + dx, p.z + dz) && !blocker(p, dx, dz, others)) {
    p.x += dx;
    p.z += dz;
  } else {
    if (open(p.x + dx, p.z) && !blocker(p, dx, 0, others)) p.x += dx;
    if (open(p.x, p.z + dz) && !blocker(p, 0, dz, others)) p.z += dz;
  }
}

function turn(a) {
  a.goal = 2 - a.goal;
  a.best = Infinity;
  a.stuck = 0;
  a.side = 1;
}

// Prefer a clear route ahead, then a shoulder pass. Keep the chosen side
// until clear so two people meeting each other do not mirror every frame.
function walk(a, dt, player, others, open, dir) {
  const p = a.pos,
    { route, goal } = a;
  const dx = route[goal] - p.x,
    dz = route[goal + 1] - p.z;
  const remaining = Math.hypot(dx, dz);
  const x = p.x - player.x,
    z = p.z - player.z;
  const ahead = x * dir.x + z * dir.z;
  const across = x * dir.z - z * dir.x;
  const yieldToRunner = ahead > 0 && ahead < 1.8 && Math.abs(across) < 1.02;
  if (!yieldToRunner && a.pause > 0) {
    a.pause -= dt;
    return;
  }
  if (remaining < 0.055) {
    turn(a);
    a.pause = 1.8;
    return;
  }
  if (remaining < a.best - 0.08) {
    a.stuck = 0;
    a.best = remaining;
  } else a.stuck += dt;
  if (a.stuck > 1.55) {
    // No passing space or a shopper is standing at the destination.
    turn(a);
    return;
  }

  let bearing = Math.atan2(dx, dz);
  if (yieldToRunner) {
    const side = across < 0 ? -1 : 1;
    bearing = Math.atan2(dir.z * side, -dir.x * side);
    a.pause = 0;
  }
  const stride = Math.min(remaining, dt * a.speed);
  const probe = yieldToRunner ? stride : Math.min(0.86, remaining);
  for (const angle of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
    const heading = bearing + (angle * a.side * Math.PI) / 8;
    const u = Math.sin(heading),
      v = Math.cos(heading);
    if (
      !open(p.x + u * probe, p.z + v * probe) ||
      !open(p.x + u * stride, p.z + v * stride) ||
      // Two swinging baskets each sweep up to 53 cm while passing.
      blocker(p, u * probe, v * probe, others, 1.06)
    )
      continue;
    if (angle < 0) a.side *= -1;
    p.x += u * stride;
    p.z += v * stride;
    return;
  }
}

// Each agent owns its actual world position. Never snap it back to a
// time-indexed route after it yields, turns or waits for a gap.
export function makeCrowd(positions, open = free, routes = stops) {
  const agents = positions.map((pos) => ({ pos }));
  let staff = [];
  const dir = { x: 0, z: 0 };
  function reset(random = Math.random) {
    dir.x = dir.z = 0;
    const used = [{ x: entry[0], z: entry[1] }, ...staff];
    const available = [...routes];
    for (const a of agents) {
      let found = false;
      const start = Math.floor(random() * available.length);
      for (let i = 0; i < available.length && !found; i++) {
        const slot = (i + start) % available.length;
        const route = available[slot];
        const [x, z, X, Z] = route;
        const t = random();
        for (let j = 0; j < 20; j++) {
          const part = (t + j / 20) % 1;
          const pos = { x: x + (X - x) * part, z: z + (Z - z) * part };
          if (!open(pos.x, pos.z) || used.some((q) => distance(pos, q) < 1.75))
            continue;
          Object.assign(a.pos, pos);
          const goal = random() < 0.5 ? 0 : 2;
          Object.assign(a, {
            route,
            goal,
            side: 1,
            stuck: 0,
            best: Infinity,
            pause: 0,
            speed: 1.04 + random() * 0.32,
            stride: 0,
            walking: false,
            heading: Math.atan2(route[goal] - pos.x, route[goal + 1] - pos.z),
          });
          used.push(a.pos);
          available.splice(slot, 1);
          found = true;
          break;
        }
      }
      if (!found) throw Error("No clear shopper spawn on the available routes");
    }
  }
  function move(pos, dx, dz, isFree = open, staffPositions = []) {
    staff = staffPositions;
    const length = Math.hypot(dx, dz);
    dir.x = length ? dx / length : 0;
    dir.z = length ? dz / length : 0;
    if (!length) return;
    const n = Math.ceil(length / 0.045);
    const others = [...positions, ...staff];
    for (let i = 0; i < n; i++) stepPlayer(pos, dx / n, dz / n, isFree, others);
  }
  function update(dt, player) {
    const steps = Math.ceil(dt / 0.05);
    for (const a of agents) {
      const { x, z } = a.pos;
      const others = [
        player,
        ...staff,
        ...positions.filter((p) => p !== a.pos),
      ];
      for (let k = 0; k < steps; k++)
        walk(a, dt / steps, player, others, open, dir);
      const dx = a.pos.x - x,
        dz = a.pos.z - z;
      const travel = Math.hypot(dx, dz);
      a.walking = travel > 0.00001;
      if (a.walking) {
        a.heading = Math.atan2(dx, dz);
        a.stride += travel * ((Math.PI * 2) / 1.39);
      }
    }
  }
  return { agents, reset, move, update };
}
