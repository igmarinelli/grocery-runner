import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// A carton is one continuous surface. The lid, tab, side folds and label are
// printed into its UVs so no coplanar faces can compete in the depth buffer.
export function cardboard(
  { mesh, paint },
  parent,
  p,
  spec,
  front,
  color,
  rise = 0,
) {
  const { width: w, depth: d } = spec,
    h = spec.height - rise;
  const g = new RoundedBoxGeometry(w, h, d, 1, 0.0018);
  const map = paint(640, 688, (c, W, H) => {
    c.fillStyle = "#" + color.toString(16).padStart(6, "0");
    c.fillRect(0, 0, W, H);
    c.drawImage(front.map.image, 4, 4, 384, 480);
    // The top flap has a narrow folded edge, a thumb tab and the SKU.
    c.fillStyle = "#0002";
    c.fillRect(4, 611, 384, 5);
    c.fillStyle = "#fff4";
    c.fillRect(4, 616, 384, 2);
    c.fillStyle = "#0004";
    c.fillRect(149, 611, 94, 12);
    c.fillStyle = "#ffffff25";
    c.fillRect(149, 623, 94, 2);
    c.fillStyle =
      new T.Color(color).getHSL({}).l > 0.57 ? "#1b281d" : "#fff7dd";
    c.font = "italic 800 43px Race";
    c.textAlign = "center";
    c.fillText(p.name.toUpperCase(), 196, 571, 335);
    // Folded side panel and a short run of inked bars.
    if (spec.shape === "wrap") c.drawImage(front.map.image, 400, 4, 232, 480);
    else {
      c.fillStyle = "#0002";
      c.fillRect(410, 0, 4, 484);
      c.fillStyle = "#fffc";
      c.fillRect(445, 330, 145, 86);
      c.fillStyle = "#1d291d";
      for (let x = 458; x < 575; x += 5)
        c.fillRect(x, 340, 1 + ((x * 7) % 3), 62);
      c.save();
      c.translate(530, 165);
      c.rotate(Math.PI / 2);
      c.fillStyle =
        new T.Color(color).getHSL({}).l > 0.57 ? "#1b281d" : "#fff7dd";
      c.fillText(p.name.toUpperCase(), 0, 0, 258);
      c.restore();
    }
  });
  const uv = g.attributes.uv;
  for (const [face, group] of g.groups.entries()) {
    const [x, y, width, height] =
      face === 4 || face === 5
        ? [4, 4, 384, 480]
        : face < 2
          ? [400, 4, 232, 480]
          : [4, 500, 384, 180];
    for (let i = group.start; i < group.start + group.count; i++)
      uv.setXY(
        i,
        (x + uv.getX(i) * width) / 640,
        1 - (y + (1 - uv.getY(i)) * height) / 688,
      );
  }
  map.anisotropy = 8;
  return mesh(g, new T.MeshLambertMaterial({ map }), 0, -rise / 2, 0, parent);
}
