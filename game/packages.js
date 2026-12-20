import * as T from "three";
import { packSpec } from "./packaging.js";
import { care } from "./care.js";

// Build each variety once. Clones share the surface and buffers but own all
// their transforms, so lifting one never disturbs the rest of the facing.
export function makePackages(tools) {
  const { group, mesh, oval, cyl, box, brushed, paper, label } = tools;
  const packs = new Map();
  const chrome = new T.MeshStandardMaterial({
    color: 0xe9edee,
    roughness: 0.27,
    metalness: 0.65,
  });
  const canColors = [0x006031, 0x80b926, 0x064936];
  const steel = new T.MeshStandardMaterial({
    color: 0x9ca6a8,
    roughness: 0.42,
    metalness: 0.47,
  });
  function build(p, spec) {
    const { shape, width: w, height: h, depth: d } = spec;
    const g = new T.Group();
    g.name = p.name;
    if (p.station === 23 || p.station === 27) {
      care(p, spec, g, tools);
      return g;
    }
    const body =
      shape === "beer"
        ? canColors[p.i]
        : p.name === "Penne"
          ? 0x122659
          : parseInt(p.color, 16);
    const front = label(p);
    function face(width, height, y, z, m = front) {
      return mesh(new T.PlaneGeometry(width, height), m, 0, y, z, g);
    }
    function wrap(r, top, bottom, span, material = front, rt = r) {
      return mesh(
        new T.CylinderGeometry(
          rt,
          r,
          top - bottom,
          32,
          1,
          true,
          -span / 2,
          span,
        ),
        material,
        0,
        (top + bottom) / 2,
        0,
        g,
      );
    }
    function ring(radius, y, tube = 0.0015, mat = chrome) {
      const o = mesh(new T.TorusGeometry(radius, tube, 5, 32), mat, 0, y, 0, g);
      o.rotation.x = Math.PI / 2;
      return o;
    }
    const r = w / 2;
    if (shape === "beer" || shape === "soda") {
      const top = h * 0.5,
        bottom = -top;
      // Rolled bead, neck, recessed lid and foot. Two opposed print panels
      // run around the curved metal so a can reads on the shelf and in hand.
      cyl(0, -0.004, 0, r, h - 0.029, body, g);
      cyl(0, top - 0.011, 0, r * 0.818, 0.015, chrome, g, r);
      cyl(0, bottom + 0.006, 0, r, 0.009, steel, g, r * 0.855);
      ring(r * 0.84, bottom + 0.002, 0.002);
      cyl(0, top - 0.0036, 0, r * 0.818, 0.002, steel, g);
      ring(r * 0.8, top - 0.002, 0.0019);
      ring(r * 0.648, top - 0.0029, 0.00085);
      oval(0, top - 0.0023, 0.012, 0.011, 0.0007, 0.014, 0x545e62, g);
      const tab = ring(0.0074, top - 0.0011, 0.00115);
      tab.scale.y = 1.44;
      tab.position.z = -0.009;
      box(0, top - 0.0016, 0.002, 0.013, 0.002, 0.007, chrome, g, 0.0008);
      cyl(0, top - 0.0006, 0, 0.002, 0.0012, steel, g);
      for (const dir of [0, Math.PI])
        wrap(r + 0.00045, top - 0.019, bottom + 0.011, 2.52).rotation.y = dir;
    } else if (shape === "tin") {
      cyl(0, 0, 0, r - 0.002, h - 0.006, brushed, g);
      for (const side of [-1, 1]) {
        ring(r - 0.002, side * (h * 0.5 - 0.002), 0.0019);
        ring(r * 0.81, side * (h * 0.5 - 0.003), 0.001);
      }

      // Carry the left and right trim around the sides of the tin.
      const wrapMap = tools.paint(768, front.map.image.height, (ctx, w, h) => {
        const img = front.map.image;
        for (const x of [0, w / 2]) {
          ctx.drawImage(img, 0, 0, 3, h, x, 0, 68, h);
          ctx.drawImage(img, x + 68, 0, 248, h);
          ctx.drawImage(img, img.width - 3, 0, 3, h, x + 316, 0, 68, h);
        }
      });
      wrapMap.anisotropy = 8;
      const printed = front.clone();
      printed.map = wrapMap;
      wrap(
        r - 0.001,
        h / 2 - 0.004,
        -h / 2 + 0.004,
        Math.PI * 2,
        printed,
      ).rotation.y = Math.PI / 2;
    } else if (["tub", "roll", "canister"].includes(shape)) {
      const rb = shape === "tub" ? r * 0.79 : r * 0.984;
      cyl(0, -0.002, 0, r * 0.986, h - 0.005, paper, g, rb);
      wrap(rb + 0.00065, h / 2 - 0.009, -h / 2 + 0.003, 2.19, front, r);
      cyl(0, h / 2 - 0.005, 0, r, 0.01, body, g);
      if (shape === "roll")
        for (let i = -5; i < 6; i++) ring(r * 0.983, i * 0.019, 0.0017, paper);
    } else if (shape === "gable" || shape === "broth") {
      const shoulder = h * 0.29;
      box(0, -h * 0.105, 0, w, h * 0.79, d, body, g, 0.003);
      face(w - 0.004, h * 0.784, -h * 0.105, d / 2 + 0.0005);
      for (const sign of [-1, 1]) {
        const slope = h * 0.174;
        box(
          0,
          shoulder + slope / 2,
          (sign * d) / 4,
          w,
          0.004,
          Math.hypot(slope, d / 2),
          paper,
          g,
        ).rotation.x = sign * Math.atan2(slope, d / 2);
      }
      box(0, h * 0.48, 0, w, h * 0.04, 0.009, body, g);
      const cap = cyl(0, h * 0.393, d * 0.297, 0.018, 0.015, body, g);
      cap.rotation.x = Math.atan2(h * 0.174, d / 2);
    } else if (["pillow", "pouch", "brick", "sack"].includes(shape)) {
      // Creased crimp seals, broad gusseted bottoms on stand-up packs.
      const bag = new T.BoxGeometry(w, h, d, 12, 15, 2);
      const pos = bag.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        const u = (x * 2) / w,
          v = (y * 2) / h;
        const seal = shape === "pillow" ? Math.abs(v) : Math.max(0, v);
        const fill =
          1 - Math.pow(seal, shape === "brick" || shape === "sack" ? 9 : 5);
        const crease =
          Math.sin(25 * u + 6 * v) * 0.052 * seal +
          Math.sin(9 * v + u * 5) * 0.032;
        const edge = shape === "sack" || shape === "brick" ? 0.17 : 0.48;
        pos.setXYZ(
          i,
          x * (0.958 + 0.038 * Math.cos(4 * v)),
          y,
          z * (0.07 + fill * (0.94 - edge * u * u + crease)),
        );
      }
      bag.computeVertexNormals();
      mesh(bag, front, 0, 0, 0, g);
      box(0, h / 2 - 0.004, 0, w * 0.954, 0.008, 0.009, body, g, 0.001);
      if (shape === "pillow")
        box(0, -h / 2 + 0.004, 0, w * 0.954, 0.008, 0.009, body, g, 0.001);
      if (shape === "brick")
        box(0, h * 0.457, 0, w * 0.99, 0.012, 0.03, 0xae8743, g, 0.001);
    } else if (shape === "carton") {
      box(0, 0, 0, w, h, d, body, g, 0.0024);
      face(w - 0.002, h - 0.002, 0, d / 2 + 0.00035);
      box(0, h / 2 - 0.002, -0.001, w - 0.004, 0.004, d - 0.005, paper, g);
      // Folded paperboard side seam.
      box(-w / 2, 0, -d * 0.37, 0.001, h - 0.006, 0.0025, paper, g);
    } else throw Error("No package model for " + p.name);
    return g;
  }
  return function unit(p, parent, x, base, z) {
    const spec = packSpec(p);
    if (!packs.has(p)) packs.set(p, build(p, spec));
    const result = packs.get(p).clone();
    result.position.set(x, base + spec.height / 2, z);
    parent.add(result);
    return result;
  };
}
