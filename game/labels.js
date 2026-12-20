import pantry from "./assets/Pantry.png";
import sundries from "./assets/Sundries.png";
import brandArt from "./assets/Brands.png";
import { houseLabel } from "./house-label.js";
import milk from "./assets/Dairy.png";
import * as T from "three";
import art from "./assets/Groceries.png";
import { counters, productName } from "./market-data.js";
export async function packageArt(paint) {
  const photo = await new T.ImageLoader().loadAsync(art);
  const dairy = await new T.ImageLoader().loadAsync(milk);
  const [brands,...sheets]=await Promise.all([brandArt,pantry,sundries].map(src=>new T.ImageLoader().loadAsync(src)));
  const branded=["Lager","Pale ale","Pilsner","Tomato soup","Chicken soup","Penne"];
  const products = counters.slice(5).flatMap((s) => s.products);
  const packs = new Map();
  const brand = [
    "North Bay",
    "Goldmill",
    "Wild Valley",
    "Forno",
    "Meadow",
    "Crisp Cut",
    "Highfield",
    "Golden Acres",
    "Rio Verde",
    "Pinto Ranch",
    "Orchard",
    "Highfield",
    "Tidewater",
    "Sun Grove",
    "Casa Rita",
    "River Mill",
    "Daybreak",
    "Goldmill",
    "Night Owl",
    "Crisp Cut",
  ];
  return (p) => {
    if (packs.has(p)) return packs.get(p);
    const i = products.indexOf(p),
      theme = i < 0 ? p.i % 3 : i % 4;
    const id=branded.indexOf(p.name);
    const map = paint(384, id>=0?576:480, (c, w, h) => {
      if(id>=0){
        const W=brands.width/3,H=brands.height/2;
        c.drawImage(brands,(id%3)*W+2,Math.floor(id/3)*H+2,W-4,H-4,0,0,w,h);
        return;
      }
      if(p.station>=16)return houseLabel(c,p,w,h,sheets);
      const bg = "#" + p.color,
        cream = "#fff4db",
        ink = ["#123827", "#4e2417", "#141f3b", "#851d22"][theme];
      function band(color, y, height) {
        c.fillStyle = color;
        c.fillRect(0, y, w, height);
      }
      function line(str, y, font, color) {
        c.font = font;
        c.fillStyle = color;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(str, 192, y, 354);
      }
      band(bg, 0, h);
      if (i < 0) {
        const cell = p.name === "Butter" ? 5 : p.i;
        band(cream, 10, 140);
        line(
          p.i === 1 ? "Harvest Mill" : "Clover Hill",
          45,
          "italic bold 50px Georgia",
          ink,
        );
        line(productName(p).toUpperCase(), 108, "italic 800 78px Race", ink);
        c.drawImage(
          dairy,
          (cell % 3) * 512 + 4,
          Math.floor(cell / 3) * 512 + 4,
          504,
          504,
          0,
          150,
          384,
          287,
        );
        line(
          p.i === 1 ? "O A T   D R I N K" : "F A R M   F R E S H",
          458,
          "bold 20px DM",
          cream,
        );
        return;
      }
      const stepX = photo.width / 5,
        stepY = photo.height / 4;
      const low = theme === 1 || theme === 3;
      const top = low ? 42 : 145;
      c.drawImage(
        photo,
        (i % 5) * stepX + 3,
        Math.floor(i / 5) * stepY + 3,
        stepX - 6,
        stepY - 6,
        0,
        top,
        w,
        312,
      );
      band(theme === 2 ? ink : bg, 0, 53);
      line(
        brand[i],
        28,
        theme === 2 ? "bold 36px DM" : "italic bold 42px Georgia",
        cream,
      );
      const by = low ? 334 : 52;
      band(theme === 3 ? ink : cream, by, 93);
      band("#e1b34d", by, 4);
      band("#e1b34d", by + 89, 4);
      line(
        p.name.toUpperCase(),
        by + 49,
        theme === 2 ? "bold 59px Georgia" : "italic 800 82px Race",
        theme === 3 ? cream : ink,
      );
      band(ink, 426, 54);
      line(
        (i < 6 ? "FRESH FROZEN" : i < 14 ? "FARMHOUSE" : "PANTRY") +
          "   •   " +
          (i < 6 ? "16 OZ" : i < 14 ? "14 OZ" : "12 OZ"),
        453,
        "bold 22px DM",
        cream,
      );
    });
    map.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ map, roughness: 0.42 });
    packs.set(p, m);
    return m;
  };
}
