import * as T from "three";
import { bounds, walls } from "./market-data.js";
import { clear } from "./paths.js";

// Bake the luminous stroke, soft spill and dark contact edge once. The narrow
// dark edge keeps a translucent yellow-green mark readable on pale terrazzo.
function chevron() {
  const size = 192,
    data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = Math.abs((i + 0.5) / size - 0.5),
        y = (j + 0.5) / size - 0.5;
      const t = T.MathUtils.clamp(
        (x * 0.25 + (0.173 - y) * 0.31) / (0.25 ** 2 + 0.31 ** 2),
        0,
        1,
      );
      const d =
        Math.hypot(x - 0.25 * t, y - 0.173 + 0.31 * t) - (0.066 - 0.028 * t);
      const core = 1 - T.MathUtils.smoothstep(d, -0.01, 0.003);
      const rim = 1 - T.MathUtils.smoothstep(d, 0.008, 0.047);
      const glow = Math.exp(-110 * Math.max(0, d) ** 2);
      const light = core + 0.86 * (1 - rim);
      const k = 4 * (j * size + i);
      data[k] = 32 + 190 * light;
      data[k + 1] = 65 + 190 * light;
      data[k + 2] = 36 + 37 * light + 92 * core * core;
      data[k + 3] = 255 * (0.45 * glow + 0.55 * rim);
    }
  const map = new T.DataTexture(data, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function fits(x, z, r) {
  return (
    x >= bounds[0] + r &&
    z >= bounds[1] + r &&
    x <= bounds[2] - r &&
    z <= bounds[3] - r &&
    !walls.some(
      ([l, t, h, b]) => x > l - r && x < h + r && z > t - r && z < b + r,
    )
  );
}

function available(here, x, z, size, markers, index) {
  if (!fits(x, z, size * 0.36)) return false;
  for (let j = 0; j < index; j++) {
    const other = markers[j];
    if (!other.visible) continue;
    const pos = other.position;
    if (Math.hypot(pos.x - x, pos.z - z) < (size + other.scale.x) * 0.39)
      return false;
  }
  return clear(here, [x, z]);
}

// Search the floor in perspective columns. When several routes share a corner
// they keep separate lanes. If a column ends at a shelf, try its neighbours
// before accepting a shorter sightline (visible when looking down).
function place(here, yaw, depth, preferred, markers, index, blend) {
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const marker = markers[index];
  let best = Infinity,
    bestX,
    bestZ,
    bestSize;
  for (const shift of [
    0, -0.16, 0.16, -0.32, 0.32, -0.48, 0.48, -0.64, 0.64, -0.8, 0.8,
  ]) {
    const lane = preferred + shift;
    if (Math.abs(lane) > 0.58 || Math.abs(shift) >= best) continue;
    for (let d = depth; d > 0.65; d -= 0.23) {
      const cost = Math.abs(shift) + 0.16 * (depth - d) + Math.max(0, 3.54 - d);
      if (cost >= best) break;
      const x = here[0] + d * (lane * cos - sin),
        z = here[1] - d * (lane * sin + cos);
      const size = Math.min(0.76, d * 0.19) * (1 - 0.065 * index);
      if (!available(here, x, z, size, markers, index)) continue;
      bestX = x;
      bestZ = z;
      bestSize = size;
      best = cost;
      break;
    }
  }
  if (!Number.isFinite(best)) return false;
  const prev = marker.position;
  // Ease small changes in preferred lane, but snap past an obstruction or warp.
  if (marker.visible && Math.hypot(bestX - prev.x, bestZ - prev.z) < 1.2) {
    const x = T.MathUtils.lerp(prev.x, bestX, blend),
      z = T.MathUtils.lerp(prev.z, bestZ, blend);
    if (available(here, x, z, bestSize, markers, index)) {
      bestX = x;
      bestZ = z;
    }
  }
  marker.position.set(bestX, 0.017, bestZ);
  marker.scale.setScalar(bestSize);
  return true;
}

export function makeGroundCues(world) {
  const group = new T.Group();
  group.name = "Floor directions";
  world.add(group);
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const map = chevron();
  const markers = Array.from({ length: 3 }, () => {
    const marker = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
      }),
    );
    marker.visible = false;
    group.add(marker);
    return marker;
  });
  let previous = -Infinity;
  function update(pos, yaw, paths, now) {
    const blend = 1 - Math.exp(-Math.max(0, now - previous) / 48);
    previous = now;
    const here = [pos.x, pos.z];
    const depth = (4.58 * pos.y) / 1.602;
    markers.forEach((marker, i) => {
      const route = paths?.[i];
      if (!Number.isFinite(route?.distance) || !route.path.length) {
        marker.visible = false;
        return;
      }
      // Use the first reachable bend rather than the vector to the destination.
      // Radar and simulation clocks differ, so a corner can just have been passed.
      const next =
        route.path.find((p) => Math.hypot(p[0] - pos.x, p[1] - pos.z) > 0.08) ??
        route.path.at(-1);
      const angle = Math.atan2(pos.x - next[0], pos.z - next[1]);
      const lateral = Math.sin(yaw - angle) * 0.29;
      marker.visible = place(here, yaw, depth, lateral, markers, i, blend);
      if (!marker.visible) return;
      marker.rotation.y = angle;
      const near = 1 / (1 + route.distance * 0.16);
      const pulse = 0.025 * Math.sin(now * 0.0034 - i * 0.64);
      marker.material.opacity = 0.68 + 0.25 * near - 0.088 * i + pulse;
    });
  }
  return { group, update };
}
