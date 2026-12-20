import * as T from "three";
import { counters } from "./market-data.js";
import { clear } from "./paths.js";

// Distinguish the three routes by both shape and colour.
// Use the same colours and type on the shopping list.
export const routeColors = ["#d7ff51", "#92eadc", "#ffca85"];
export const routeSymbols=["●","◆","▲"];
function markerMap(index) {
  // The headless path tests evaluate transforms without a DOM.
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const c = canvas.getContext("2d");
  c.fillStyle = routeColors[index];
  c.beginPath();
  c.arc(48, 48, 42, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = c.fillStyle = "#102820";
  c.lineWidth = 7;
  c.stroke();
  c.beginPath();
  if(index===0)c.arc(48,48,20,0,Math.PI*2);
  else {
    const points=index===1?[[48,20],[75,48],[48,76],[21,48]]:[[48,19],[76,68],[20,68]];
    for(const [x,y] of points)c.lineTo(x,y);
  }
  c.fill();
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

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

// Paint a fixed approach mark for each section. The mark points at the
// display even if the player turns around. Never reveal a hidden variant.
export function floorMark(route) {
  if (route.sideMark) return route.sideMark;
  const item = route.item;
  if (!item) return { point: route.path.at(-1), angle: Math.PI };
  const station = counters[item.station];
  if (item.hint) return { point: station.at(0, 1.48), angle: station.angle };
  // Separate closely spaced facings into staggered rows. Their addresses are
  // independent of distance rank, player pose and other items on the list.
  const dense = station.width / station.products.length < 0.6;
  const u = dense ? ((item.i % 3) - 1) * 0.6 : item.u;
  const d = dense ? 1.44 + Math.floor(item.i / 3) * 0.6 : 1.48;
  return { point: station.at(u, d), angle: station.angle };
}

export const cueRange = 10;
export function makeGroundCues(world) {
  const group = new T.Group();
  group.name = "Floor directions";
  world.add(group);
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const map = chevron();
  const markers = Array.from({ length: 3 }, (_, index) => {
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
    const badge = new T.Sprite(
      new T.SpriteMaterial({
        map: markerMap(index),
        transparent: true,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    badge.scale.setScalar(0.28);
    badge.position.y = 0.274;
    marker.add(badge);
    marker.visible = false;
    group.add(marker);
    return marker;
  });
  const screen = new T.Vector3();
  function update(pos, yaw, paths, now, camera) {
    const here = [pos.x, pos.z];
    markers.forEach((marker, i) => {
      const route = paths?.[i];
      marker.visible = false;
      if (!(route?.distance < cueRange) || !route.path.length) return;
      const { point, angle } = floorMark(route);
      if (!clear(here, point)) return;
      marker.position.set(point[0], 0.017, point[1]);
      marker.scale.setScalar(0.78);
      marker.rotation.y = angle;
      // Routes refresh less often than animation frames. Use the live distance
      // to the mark itself so even a sprint produces a continuous fade.
      const distance = Math.hypot(pos.x - point[0], pos.z - point[1]);
      let fade = Math.sqrt(1 - T.MathUtils.smoothstep(distance, 1.8, cueRange));
      if (camera) {
        // Fade at the viewport edge without sliding marks back into view.
        screen.copy(marker.position).applyMatrix4(camera.matrixWorldInverse);
        if (screen.z >= -0.05) return;
        const radius = (0.28 * camera.projectionMatrix.elements[5]) / -screen.z;
        screen.applyMatrix4(camera.projectionMatrix);
        const edge = Math.max(
          Math.abs(screen.x) + radius / camera.aspect,
          Math.abs(screen.y) + radius,
        );
        fade *= 1 - T.MathUtils.smoothstep(edge, 0.94, 1.18);
      }
      if (fade < 0.012) return;
      marker.visible = true;
      marker.material.opacity = (1 - 0.07 * i) * fade;
      const badge = marker.children[0];
      badge.visible = !!route.item;
      badge.material.opacity = fade;
    });
  }
  return { group, update };
}
