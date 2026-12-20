import { shelfTag } from "./aisles.js";
import {
  walls,
  counters,
  lanes,
  free,
  fixtures,
  perimeter,
  bounds,
} from "./market-data.js";
// Clearance checks use the same inset perimeter and fixture footprints as
// movement. Reject boxes outside the segment before testing entry/exit times.
export function clear([x, z], [u, v]) {
  const x1 = Math.min(x, u),
    z1 = Math.min(z, v),
    x2 = Math.max(x, u),
    z2 = Math.max(z, v);
  if (x1 < bounds[0] || x2 > bounds[2] || z1 < bounds[1] || z2 > bounds[3])
    return false;
  const dx = u - x,
    dz = v - z;
  for (const [a, b, c, d] of walls) {
    if (x2 <= a || x1 >= c || z2 <= b || z1 >= d) continue;
    if (!dx || !dz) return false;
    const enterX = ((dx > 0 ? a : c) - x) / dx,
      leaveX = ((dx > 0 ? c : a) - x) / dx;
    const enterZ = ((dz > 0 ? b : d) - z) / dz,
      leaveZ = ((dz > 0 ? d : b) - z) / dz;
    if (enterX < leaveZ && enterZ < leaveX) return false;
  }
  return true;
}
// Bias waypoints away from edges for steering. Keep a tight turn when a
// full 8 cm offset would incorrectly erase a narrow but walkable passage.
const corners = [];
for (const [l, t, r, b] of walls) {
  for (const [x, z, i, j] of [
    [l, t, -1, -1],
    [r, t, 1, -1],
    [l, b, -1, 1],
    [r, b, 1, 1],
  ]) {
    for (const margin of [0.08, 0.02, 0.005]) {
      const p = [x + i * margin, z + j * margin];
      if (!free(...p)) continue;
      corners.push(p);
      break;
    }
  }
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const edges = corners.map((a) =>
  corners.map((b) => (clear(a, b) ? dist(a, b) : Infinity)),
);
export function directions(here) {
  const costs = corners.map((c) => (clear(here, c) ? dist(here, c) : Infinity));
  const via = costs.map(() => -1);
  const left = new Set(corners.keys());
  while (left.size) {
    let i = -1;
    for (const k of left) if (i < 0 || costs[k] < costs[i]) i = k;
    if (!Number.isFinite(costs[i])) break;
    left.delete(i);
    for (const j of left) {
      const n = costs[i] + edges[i][j];
      if (n < costs[j]) {
        costs[j] = n;
        via[j] = i;
      }
    }
  }
  return (to) => {
    if (clear(here, to)) return { distance: dist(here, to), path: [to] };
    let distance = Infinity,
      idx = -1;
    corners.forEach((c, j) => {
      const n = costs[j] + dist(c, to);
      if (n < distance && clear(c, to)) {
        distance = n;
        idx = j;
      }
    });
    if (idx === -1) return { distance: Infinity, path: [] };
    const path = [to];
    while (idx !== -1) {
      path.unshift(corners[idx]);
      idx = via[idx];
    }
    return { distance, path };
  };
}
export function hints(here, remaining, openLane) {
  const route = directions(here);
  const stops = remaining.length
    ? remaining.map((p) => counters[p.station].approach)
    : (openLane ? [openLane] : lanes).map((l) => [l.x, l.z - 1.6]);
  return stops
    .map((stop, i) => {
      const item = remaining[i];
      if (item?.kind === "box" || item?.kind === "can") {
        const s = counters[item.station];
        const side = here[0] > s.x ? 1 : -1;
        const { u } = shelfTag(item.i, s.products.length);
        const point = [s.x + side * (s.width / 2 + 0.68), s.z - 3.91 - side * u];
        // Down the aisle the stock is repeated on both long faces. Keep
        // the endcap for shoppers approaching across the front walkway.
        const inAisle = Math.abs(here[0] - s.x) > s.width / 2 + 0.25;
        if (clear(here, point) && (inAisle || here[1] < s.z || !clear(here, stop))) {
          return { item, distance: dist(here, point), path: [point],
            sideMark: { point, angle: side * Math.PI / 2 } };
        }
      }
      return { ...route(stop), item };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, remaining.length ? 3 : 1);
}
export function radar(ui, here, yaw, remaining, openLane) {
  const paths = hints(here, remaining, openLane);
  const ctx = ui.radar.getContext("2d");
  ctx.clearRect(0, 0, 320, 320);
  ctx.save();
  ctx.translate(160, 160);
  ctx.rotate(yaw);
  ctx.scale(27, 27);
  ctx.translate(-here[0], -here[1]);
  ctx.fillStyle = "#b6cebd60";
  const rect = (x, z, w, h) => ctx.fillRect(x, z, w, h);
  for (const [x, z, r, b] of fixtures) rect(x, z, r - x, b - z);
  if (openLane && !remaining.length) {
    ctx.fillStyle = "#90ffb5";
    rect(openLane.x - 1.65, openLane.z - 0.3, 3.3, 0.7);
  }
  ctx.strokeStyle = "#fff9e963";
  ctx.lineWidth = 0.09;
  const [left, back, right, front] = perimeter;
  ctx.strokeRect(left, back, right - left, front - back);
  ctx.restore();
  ctx.fillStyle = "#d3ff50";
  ctx.beginPath();
  ctx.moveTo(160, 140);
  ctx.lineTo(174, 175);
  ctx.lineTo(160, 170);
  ctx.lineTo(146, 175);
  ctx.fill();
  return paths;
}
