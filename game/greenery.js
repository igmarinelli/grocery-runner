import * as T from "three";
export function plantings({
  still,
  mesh,
  cyl,
  paint,
  group,
  metal,
  box,
  wood,
  shade,
}) {
  let seed = 599;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blade = new T.PlaneGeometry(1, 1, 6, 14);
  const pos = blade.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i) + 0.5;
    pos.setXYZ(
      i,
      x * Math.pow(Math.sin(y * Math.PI), 0.69),
      y - 0.42 * y * y * y,
      0.52 * y * y + 0.15 * Math.abs(x) * Math.sin(Math.PI * y),
    );
  }
  blade.computeVertexNormals();
  const leaf = [
    ["#133d18", "#679438"],
    ["#355220", "#96a844"],
    ["#0d3821", "#417957"],
  ].map(([a, b]) => {
    const map = paint(96, 192, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 192);
      g.addColorStop(0, b);
      g.addColorStop(1, a);
      c.fillStyle = g;
      c.fillRect(0, 0, 96, 192);
      c.strokeStyle = "#e2f09b66";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(48, 0);
      c.lineTo(48, 192);
      c.stroke();
      c.lineWidth = 0.6;
      for (let i = 0; i < 24; i++)
        for (let s of [-1, 1]) {
          c.beginPath();
          c.moveTo(48, 15 + i * 8);
          c.quadraticCurveTo(48 + s * 33, i * 8, 48 + s * 52, i * 8 - 14);
          c.stroke();
        }
    });
    return new T.MeshStandardMaterial({
      map,
      side: T.DoubleSide,
      roughness: 0.43,
    });
  });
  function grow(parent, x, y, z, n, height, down = false) {
    for (let j = 0; j < n; j++) {
      const a = j * 2.4,
        r = 0.04 + 0.105 * rand();
      const m = mesh(
        blade,
        leaf[j % 3],
        x + r * Math.cos(a),
        y,
        z + r * Math.sin(a),
        parent,
      );
      const h = height * (0.6 + 0.47 * rand());
      m.scale.set(h * (0.16 + 0.2 * rand()), h, h);
      m.rotation.set(
        (down ? 1.77 : -0.64) + 1.16 * rand(),
        -a,
        0.18 * rand() - 0.09,
        "YXZ",
      );
    }
  }
  for (const x of [-9.6, 9.76, 3.23, -3.39]) {
    cyl(x, 0.39, 0.19, 0.3, 0.76, 0xb5754a, still, 0.203);
    cyl(x, 0.755, 0.19, 0.318, 0.074, 0xb2704c);
    cyl(x, 0.793, 0.19, 0.292, 0.012, 0x443020);
    shade(x, 0.014, 0.19, 1.27, 1.2);
    grow(still, x, 0.787, 0.19, 34, 1.13);
  }
  for (const [x, y, z] of [
    ...[6.55,12.22,18,23.9].flatMap(z=>[13.45,18.05].map(x=>[x,3.58,z])),
    ...[-13.6,-9.75,-5.9,-2.05,1.8,5.65,9.5].flatMap(x=>[5.22,16.18].map(z=>[x,3.71,z])),
    [-2.8, 2.77, -0.21],
    [2.72, 2.77, -0.21],
  ]) {
    const pot = group(x, y, z);
    cyl(0, 0, 0, 0.224, 0.28, metal, pot, 0.166);
    for (const s of [-1, 1])
      cyl(s * 0.15, (4.37 - y) / 2, 0, 0.006, 4.37 - y, metal, pot);
    grow(pot, 0, 0.113, 0, 19, 0.49);
    for (let j = 0; j < 4; j++) {
      const a = j * 1.65;
      const length = 0.28 + rand() * 0.63;
      for (let k = 0; k < 8; k++)
        grow(
          pot,
          0.29 * Math.cos(a),
          0.12 - (length * k) / 8,
          0.29 * Math.sin(a),
          3,
          0.188,
          true,
        );
    }
  }
}
