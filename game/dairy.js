import * as T from "three";
import { money, productName } from "./market-data.js";

// Five open shelves. The light strips and price rails sit in front of the packs.
export function dairy({
  s,
  g,
  box,
  mesh,
  paint,
  panel,
  stock,
  shade,
  packages,
}) {
  const w = s.width,
    bay = w / s.products.length;
  const trim = new T.MeshStandardMaterial({
    color: 0x243b3d,
    roughness: 0.43,
    metalness: 0.38,
  });
  const lamp = new T.MeshBasicMaterial({ color: 0xc8f3ff });
  // Four bays of punched sheet metal. Bake the cool falloff of the LEDs
  // into the rear wall so we don't add real-time lights to every product.
  const back = new T.MeshBasicMaterial({
    map: paint(1024, 640, (c, width, height) => {
      for (let row = 0; row < 5; row++) {
        const y = row * 128;
        const light = c.createLinearGradient(0, y, 0, y + 128);
        light.addColorStop(0, "#e0f9ff");
        light.addColorStop(0.23, "#badbe8");
        light.addColorStop(1, "#668596");
        c.fillStyle = light;
        c.fillRect(0, y, width, height / 5);
        for (let x = 0; x < width; x += 256) {
          c.fillStyle = "#324e60";
          c.fillRect(x, y, 4, 128);
          for (let i = 12; i < 250; i += 9) {
            for (let j = 5; j < 126; j += 8) {
              c.fillStyle = "#ecffff90";
              c.fillRect(x + i, y + j + 2, 4, 2);
              c.fillStyle = "#253746b0";
              c.fillRect(x + i, y + j, 4, 2);
            }
          }
        }
      }
    }),
  });
  const enamel = new T.MeshLambertMaterial({ color: 0xb7d2de });
  const stainless = new T.MeshBasicMaterial({
    map: paint(512, 128, (c, width, height) => {
      const finish = c.createLinearGradient(0, 0, 0, height);
      for (const [t, color] of [
        [0, "#84979f"],
        [0.13, "#e1eaec"],
        [0.4, "#c8d6dd"],
        [0.85, "#91a3af"],
        [1, "#687e89"],
      ])
        finish.addColorStop(t, color);
      c.fillStyle = finish;
      c.fillRect(0, 0, width, height);
      for (let y = 0; y < height; y++) {
        c.fillStyle = y % 3 ? "#253f510c" : "#ffffff20";
        c.fillRect(0, y, width, 1);
      }
    }),
  });
  const display = new T.MeshBasicMaterial({
    map: paint(512, 136, (c, width, height) => {
      c.fillStyle = "#0b1c28";
      c.fillRect(0, 0, width, height);
      c.lineWidth = 6;
      c.strokeStyle = "#84efff";
      c.save();
      c.translate(74, 68);
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, 47);
        c.moveTo(-14, 37);
        c.lineTo(0, 24);
        c.lineTo(14, 37);
        c.stroke();
      }
      c.restore();
      c.fillStyle = "#a3f7ff";
      c.font = "bold 112px monospace";
      c.textBaseline = "middle";
      c.fillText("37°F", 154, 76);
      c.fillStyle = "#99fda6";
      c.beginPath();
      c.arc(468, 68, 9, 0, 2 * Math.PI);
      c.fill();
    }),
  });

  // Fit the insulated sides between the plinth and the air curtain.
  const innerWidth = w - 0.088;
  box(0, 1.285, -0.427, innerWidth, 1.988, 0.143, trim, g);
  box(0, 1.29, -0.344, innerWidth, 1.96, 0.027, back, g);
  box(0, 0.147, 0.05, w, 0.295, 1.06, trim, g, 0.02);
  box(0, 0.16, 0.583, w - 0.08, 0.218, 0.034, enamel, g, 0.006);
  for (let bayIndex = 0; bayIndex < 4; bayIndex++) {
    const x = ((bayIndex - 1.5) * w) / 4;
    box(x, 0.155, 0.603, w / 4 - 0.114, 0.144, 0.012, trim, g);
    for (let i = -2; i <= 2; i++)
      box(
        x,
        0.155 + i * 0.026,
        0.613,
        w / 4 - 0.12,
        0.012,
        0.018,
        stainless,
        g,
      );
  }
  box(0, 0.275, 0.618, w - 0.036, 0.048, 0.058, trim, g, 0.012);
  box(0, 2.385, 0.078, w, 0.222, 1.135, stainless, g, 0.014);
  box(0, 2.302, 0.648, w - 0.018, 0.046, 0.022, trim, g);
  box(0, 2.286, 0.662, w - 0.096, 0.014, 0.012, lamp, g);
  box(0, 2.261, 0.48, innerWidth, 0.02, 0.24, trim, g);
  box(0, 2.247, 0.525, w - 0.105, 0.014, 0.082, lamp, g);
  box(0, 2.4, 0.661, 0.51, 0.157, 0.044, trim, g, 0.013);
  mesh(new T.PlaneGeometry(0.465, 0.124), display, 0, 2.4, 0.686, g);
  for (const sign of [-1, 1]) {
    const x = sign * (w / 2 - 0.022);
    box(x, 1.285, 0.039, 0.044, 1.987, 1.084, enamel, g, 0.004);
    box(x, 1.285, 0.602, 0.059, 1.98, 0.07, trim, g, 0.006);
    box(x, 1.285, 0.64, 0.022, 1.938, 0.009, lamp, g);
    // Inset side panels and rubber corner guards.
    box(x + sign * 0.026, 1.29, 0.043, 0.014, 1.81, 0.9, trim, g, 0.006);
    box(x + sign * 0.035, 1.29, 0.043, 0.012, 1.788, 0.88, enamel, g, 0.005);
    for (let i = 0; i < 3; i++)
      box(
        sign * (w / 4 + 0.135),
        2.385 + i * 0.031,
        0.649,
        w / 2 - 0.43,
        0.013,
        0.013,
        trim,
        g,
        0.004,
      );
  }
  const levels = [0.356, 0.746, 1.136, 1.526, 1.916];
  for (const y of levels) {
    stock.block.push(
      box(0, y - 0.023, 0.095, innerWidth, 0.046, 0.967, enamel, g),
    );
    box(0, y - 0.043, 0.592, w - 0.11, 0.086, 0.041, trim, g);
    box(0, y - 0.088, 0.553, w - 0.13, 0.009, 0.083, lamp, g);
    box(0, y - 0.006, 0.616, w - 0.13, 0.01, 0.012, stainless, g);
    box(0, y - 0.081, 0.616, w - 0.13, 0.011, 0.011, lamp, g);
  }
  for (const p of s.products) {
    for (const y of levels) {
      panel(
        p.u,
        y - 0.043,
        0.615,
        bay * 0.86,
        0.062,
        "#f6fcff",
        [
          [
            productName(p) + "   " + money(p.cents),
            0.51,
            0.64,
            "800",
            "#133d33",
          ],
        ],
        g,
      );
      for (let j = 0; j < 4; j++) {
        const x = p.u + (j - 1.5) * 0.184;
        const pack = packages(p, g, x, y + 0.0002, 0.465);
        const contact = shade(x, y + 0.001, 0.465, 0.215, 0.218, g);
        contact.updateWorldMatrix(true, false);
        contact.removeFromParent();
        stock.add(p, pack, 0, contact);
      }
    }
  }
}
