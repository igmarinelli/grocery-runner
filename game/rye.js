import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const width = 0.288,
  height = 0.146,
  depth = 0.154;
const square = (x) => x * x;
function score(x, z) {
  const u = x + z * 0.44 + 0.002 * Math.sin(165 * z + 34 * x);
  const slit = Math.min(...[-0.083, 0, 0.083].map((i) => Math.abs(u - i)));
  return Math.max(0, 1 - square(slit / 0.009) - square(z / 0.059));
}
function dome(x, z) {
  return (
    0.018 * (1 - square(x / 0.151)) * (1 - square(z / 0.081)) -
    0.007 * score(x, z) +
    0.0013 * Math.sin(39 * x + 75 * z)
  );
}

// The crown and pan-baked sides occupy separate halves of a common atlas.
// The same flour and crust relief is used under the grazing highlight.
function crust(paint, random) {
  const lattice = Float32Array.from({ length: 65536 }, () => random() - 0.5);
  function noise(x, y) {
    const u = Math.floor(x),
      v = Math.floor(y),
      a = x - u,
      b = y - v;
    const i = (u + 256 * v) & 65535;
    return (
      (1 - b) * ((1 - a) * lattice[i] + a * lattice[(i + 1) & 65535]) +
      b *
        ((1 - a) * lattice[(i + 256) & 65535] + a * lattice[(i + 257) & 65535])
    );
  }
  return paint(640, 640, (c, W, H) => {
    const image = c.createImageData(W, H),
      pix = image.data;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = i / W - 0.5,
          z = (j % (H / 2)) / (H / 2) - 0.5;
        const crumb = noise(i * 0.31, j * 0.31),
          grain = random() - 0.5;
        const toast = noise(i * 0.04, j * 0.04),
          cloud = noise(i * 0.015, j * 0.015);
        const top = j < H / 2;
        const slit = top ? score(x * width, z * depth) : 0;
        const heat = top ? 17 * cloud : -60 * square(z + 0.18) + 22;
        const contrast =
          heat +
          38 * toast +
          37 * crumb +
          32 * grain +
          slit * (72 + 46 * grain);
        const flour =
          Math.max(0, toast + cloud + crumb * 0.4 + grain * 0.5 - 0.24) *
          (top ? 172 : 78);
        const pore = crumb + grain > 0.66 ? 31 : 0;
        const p = 4 * (i + j * W);
        pix[p] = 108 + contrast + flour - pore;
        pix[p + 1] = 52 + 0.68 * contrast + flour - pore;
        pix[p + 2] = 25 + 0.38 * contrast + flour - pore;
        pix[p + 3] = 255;
      }
    c.putImageData(image, 0, 0);
    for (let j = 0; j < 620; j++) {
      const x = 6 + random() * (W - 12),
        y = 6 + random() * (H - 12);
      const angle = Math.PI * random();
      c.fillStyle = j % 3 ? "#ffdca257" : "#190b04a8";
      c.beginPath();
      c.ellipse(x, y, 1 + random() * 4, 1.3, angle, 0, 7);
      c.fill();
    }
    // A small palette for the actual three-dimensional grains.
    ["#eed09b", "#c79854", "#7f4721", "#53331b"].forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect(i * 18, 0, 18, 16);
    });
  });
}
export function ryeModel(paint) {
  let seed = 34135;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const map = crust(paint, random);
  const loaf = new T.BoxGeometry(width, height, depth, 40, 13, 24);
  const { position, uv, normal } = loaf.attributes;
  const v = new T.Vector3(),
    q = new T.Vector3();
  const inner = new T.Vector3(
    width / 2 - 0.014,
    height / 2 - 0.014,
    depth / 2 - 0.014,
  );
  const neg = inner.clone().negate();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    q.copy(v).clamp(neg, inner);
    v.sub(q).setLength(0.014).add(q);
    const { x, y, z } = v;
    const crest = normal.getY(i) > 0.9;
    if (crest) uv.setXY(i, 0.5 + x / width, 0.75 - z / (depth * 2));
    else uv.setY(i, 0.01 + 0.48 * uv.getY(i));
    const rise = y / height + 0.5;
    v.y += rise ** 4 * dome(x, z);
    v.x *= 0.967 + 0.034 * rise + 0.007 * Math.cos(z * 101 + y * 28);
    v.z *= 0.96 + 0.04 * rise + 0.008 * Math.sin(x * 77 + y * 57);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  loaf.computeVertexNormals();
  const parts = [loaf];
  for (let n = 0; n < 126; n++) {
    const x = (random() - 0.5) * 0.251,
      z = (random() - 0.5) * 0.116;
    if (score(x, z) > 0.05) continue;
    const grain = new T.SphereGeometry(1, 6, 3);
    const u = (9 + 18 * (n % 4)) / 640;
    for (let j = 0; j < grain.attributes.uv.count; j++)
      grain.attributes.uv.setXY(j, u, 0.988);
    grain.scale(0.0026 + random() * 0.003, 0.00165, 0.0016 + random() * 0.001);
    grain.rotateY(random() * Math.PI);
    grain.translate(x, height / 2 + dome(x, z) - 0.00034, z);
    parts.push(grain);
  }
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.00195,
      roughness: 0.83,
    }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}

// The bakery layout records the counter-relative position with -Y forward.
export function ryeTray(center) {
  return Array.from({ length: 6 }, (_, i) => [
    "Rye bread",
    center + (i % 2 ? 0.155 : -0.155),
    0.055 + (1 - Math.floor(i / 2)) * 0.176,
    0.128,
    0,
    0,
    (i % 3 === 0 ? Math.PI : 0) +
      [0.017, -0.021, 0.014, -0.026, 0.025, -0.03][i],
  ]);
}
