import * as T from "three";
import atlas from "./assets/Surfaces.png";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export async function makeMaterials({ renderer, world, paint, metal, mat }) {
  const ref = await new T.ImageLoader().loadAsync(atlas);
  function swatch(i, rx = 1, ry = 1, light = 0) {
    const image = paint(504, 330, (c, w, h) => {
      c.drawImage(
        ref,
        (i % 3) * 512 + 4,
        Math.floor(i / 3) * 341 + 5,
        w,
        h,
        0,
        0,
        w,
        h,
      );
      if (light) {
        c.fillStyle = "rgba(255,255,255," + light + ")";
        c.fillRect(0, 0, w, h);
      }
    });
    image.wrapS = image.wrapT = T.MirroredRepeatWrapping;
    image.repeat.set(rx, ry);
    image.anisotropy = 8;
    return image;
  }
  const maps = {
    steel: swatch(0),
    brass: swatch(1),
    frost: swatch(2, 3, 2),
    floor: swatch(3, 14, 16, 0.21),
    reed: swatch(4),
    rubber: swatch(5, 2, 2),
    cotton: swatch(6, 2, 2, 0.56),
    jacket: swatch(7),
    jeans: swatch(8),
  };
  metal.color.set(0xffefd7);
  metal.map = maps.brass;
  metal.metalness = 0.6;
  metal.roughness = 0.38;
  const steel = new T.MeshStandardMaterial({
    map: maps.steel,
    metalness: 0.61,
    roughness: 0.31,
  });
  for (const n of [0xcb883e, 0xe5ae63, 0xb87637, 0xedb873]) {
    const m = mat(n);
    m.bumpMap = maps.reed;
    m.bumpScale = 0.0018;
  }
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  world.environment = pmrem.fromScene(room, 0.05).texture;
  world.environmentIntensity = 0.22;
  room.dispose();
  pmrem.dispose();
  return {
    maps,
    steel,
    belt: new T.MeshStandardMaterial({
      map: maps.rubber,
      roughness: 0.8,
      bumpMap: maps.rubber,
      bumpScale: 0.0018,
    }),
  };
}
export function tailor(root, maps) {
  root.traverse((o) => {
    // Several separate primitives share the knit. Every one needs UVs,
    // including the second cuff after the first assigned the bump map.
    if (!o.isMesh) return;
    const fabric = {
      "Flight jacket": maps.jacket,
      Denim: maps.jeans,
      Canvas: maps.cotton,
      Oxford: maps.cotton,
      "Rib knit": maps.jacket,
      "Leon uniform": maps.cotton,
      "Joy uniform": maps.cotton,
    }[o.material.name];
    if (!fabric || (o.material.map && o.material.map !== fabric)) return;
    const pos = o.geometry.attributes.position;
    const uv = [];
    for (let i = 0; i < pos.count; i++)
      uv.push(2.4 * (pos.getX(i) + 0.33 * pos.getZ(i)), pos.getY(i) * 2.4);
    o.geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    if (fabric !== maps.cotton) o.material.color.setScalar(1.34);
    o.material.map = fabric;
    o.material.bumpMap = fabric;
    o.material.bumpScale = 0.0006;
  });
}
