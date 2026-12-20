import * as T from "three";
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
