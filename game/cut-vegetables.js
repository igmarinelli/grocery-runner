import * as T from "three";

// A sealed, gusseted pouch with a clear window and individual branching florets.
// chiller() batches the contents once, then instances each independently pickable bag.
export function cutVegetables({
  m,
  white,
  mesh,
  box,
  cyl,
  group,
  rng,
  paint,
  printed,
  shell,
  rim,
  decal,
}) {
  const film = new T.CylinderGeometry(1, 1, 1, 36, 22, true);
  const pos = film.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const seal = T.MathUtils.smoothstep(Math.abs(y), 0.355, 0.5);
    const crease =
      0.002 * Math.sin(x * 17 + y * 6) + 0.0013 * Math.cos(y * 24 + z * 4);
    pos.setXYZ(
      i,
      (0.1 + seal * 0.004) * Math.sign(x) * Math.pow(Math.abs(x), 0.53),
      y * 0.269,
      (0.062 + crease) *
        Math.sign(z) *
        Math.pow(Math.abs(z), 0.56) *
        (1 - seal * 0.975),
    );
  }
  film.computeVertexNormals();
  const pouch = shell.clone();
  pouch.opacity = 0.22;
  pouch.roughness = 0.27;
  mesh(film, pouch, 0, 0, 0, m);
  const ink = white ? "#6a345e" : "#165535";
  const border = new T.MeshStandardMaterial({ color: ink, roughness: 0.43 });
  for (const side of [-1, 1]) {
    box(0, side * 0.138, 0, 0.209, 0.013, 0.004, border, m, 0.001);
    for (let i = -1; i <= 1; i++)
      box(0, side * 0.138 + i * 0.003, 0.0024, 0.207, 0.001, 0.0007, rim, m);
  }
  const stem = new T.MeshStandardMaterial({
    color: white ? 0xede0a9 : 0x9cbe63,
  });
  const buds = (
    white ? [0xfff3d9, 0xeee1be, 0xfffcf2] : [0x346628, 0x548637, 0x244d22]
  ).map((color) => new T.MeshStandardMaterial({ color, roughness: 0.91 }));
  const crown = new T.IcosahedronGeometry(0.014, 1);
  for (const z of [-0.024, 0.024])
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 3; col++) {
        const head = group(
          (col - 1) * 0.058 + 0.005 * (rng() - 0.5),
          (row - 1.5) * 0.05 + 0.007 * (rng() - 0.5),
          z,
          m,
        );
        head.rotation.set(
          (rng() - 0.5) * 0.8,
          rng() * Math.PI,
          (rng() - 0.5) * 5.2,
        );
        cyl(0, -0.013, 0, 0.012, 0.038, stem, head, 0.007);
        for (let j = 0; j < 7; j++) {
          const a = (j * Math.PI) / 3,
            r = j === 6 ? 0 : 0.016;
          const bud = mesh(
            crown,
            buds[Math.floor(rng() * 3)],
            r * Math.sin(a),
            j === 6 ? 0.026 : 0.012 + rng() * 0.006,
            r * Math.cos(a),
            head,
          );
          bud.rotation.set(rng(), rng(), rng());
          bud.scale.setScalar(1 + rng() * 0.23);
        }
      }
  const label = printed(
    paint(512, 216, (c, w, h) => {
      c.fillStyle = ink;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#f1d389";
      c.lineWidth = 4;
      c.strokeRect(7, 7, w - 14, h - 14);
      c.fillStyle = "#ffefc1";
      c.textAlign = "center";
      c.font = "italic bold 40px Georgia";
      c.fillText("Meadow Lane", 256, 55);
      c.fillStyle = "#fffcf4";
      c.font = "italic 800 89px Race";
      c.fillText(white ? "CUT CAULIFLOWER" : "CUT BROCCOLI", 256, 143, 462);
      c.font = "bold 23px DM";
      c.fillText("FRESH FLORETS    •    12 OZ", 256, 190);
    }),
  );
  decal(m, 0.027, 0.066, 0.153, 0.065, label);
  return [0.145, 4, 0.219];
}
