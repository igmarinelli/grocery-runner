import {specialty} from "./specialty.js";
import { checkout as checkoutLanes } from "./checkout.js";
import { department } from "./departments.js";
import { chiller } from "./chiller.js";
import { seafood } from "./seafood.js";
import { impulseDisplay } from "./impulse.js";
import { kitchen } from "./kitchen.js";
import { plantings } from "./greenery.js";
import { makeMaterials, tailor } from "./materials.js";
import { makeShoppers } from "./shoppers.js";
import { makeOrchard } from "./orchard.js";
import cuts from "./assets/Cuts.png";
import street from "./assets/Street.png";
import { makeStaff } from "./staff.js";
import { packageArt } from "./labels.js";
import { makeStock } from "./stock.js";
import * as T from "three";
import fresh from "./assets/Fresh.jpg";
import orchard from "./assets/Orchard.jpg";
import { counters, lanes, money } from "./market-data.js";
export async function makeMarket({
  renderer,
  world,
  still,
  group,
  mat,
  mesh,
  box,
  cyl,
  oval,
  shade,
  paint,
  panel,
  metal,
  wood,
  warm,
  tile,
  shelf,
  rng,
  lamp,
  checkout,
  loaves,
}) {
  const {
    maps,
    steel: brushed,
    belt,
  } = await makeMaterials({ renderer, world, paint, metal, mat });
  const green = 0x104532,
    leaf = 0x367855,
    paper = 0xffeed3,
    steel = 0x263531,
    oak = 0x855431;
  window.loadShop?.(34,"Stocking produce");
  const breakfast = await new T.TextureLoader().loadAsync(fresh);
  breakfast.colorSpace=T.SRGBColorSpace;
  breakfast.anisotropy=8;
  const breakfastMat=new T.MeshBasicMaterial({map:breakfast});
  const signImage = await new T.TextureLoader().loadAsync(orchard);
  signImage.colorSpace = T.SRGBColorSpace;
  signImage.anisotropy = 8;
  const framemap = new T.MeshBasicMaterial({ map: signImage });
  const poster = (x, y, z, w, parent) =>
    mesh(new T.PlaneGeometry(w, w / 6), framemap, x, y, z, parent);
  const label = await packageArt(paint);
  const [meatImage, streetMap] = await Promise.all([
    new T.ImageLoader().loadAsync(cuts),
    new T.TextureLoader().loadAsync(street),
  ]);
  streetMap.colorSpace = T.SRGBColorSpace;
  const streetMat = new T.MeshBasicMaterial({ map: streetMap });
  const shopfront = mesh(
    new T.PlaneGeometry(44.8, 5.75),
    streetMat,
    0,
    2.25,
    32.477,
  );
  shopfront.rotation.y = Math.PI;
  shopfront.castShadow = false;
  for (const x of Array.from({length:15},(_,i)=>(i-7)*3.19))
    box(x, 2.2, 32.35, 0.116, 4.6, 0.139, steel);
  for (const y of [0.66, 2.54, 3.98])
    box(0, y, 32.37, 44.87, 0.098, 0.107, steel);
  box(0, 0.35, 32.29, 44.8, 0.72, 0.16, wood);
  const { fruit, crate, lumber } = await makeOrchard({
    paint,
    group,
    mesh,
    cyl,
    oval,
    box,
    wood,
    world,
    rng,
  });
  function unit(p, parent, x, y, z) {
    if(p.kind==="beer"||p.kind==="candle")return impulse.jar(p,parent,x,y,z);
    const g = group(x, y, z, parent),
      color = parseInt(p.color, 16);
    if (p.family === "Milk") {
      box(0, 0, 0, 0.131, 0.216, 0.122, color, g, 0.006);
      mesh(new T.PlaneGeometry(0.126, 0.207), label(p), 0, 0, 0.062, g);
      const roof = new T.CylinderGeometry(
        0.01,
        0.09,
        0.066,
        4,
        1,
        false,
        Math.PI / 4,
      );
      mesh(roof, paper, 0, 0.139, 0, g).scale.x = 1.03;
      box(0, 0.173, 0, 0.13, 0.021, 0.014, color, g);
      cyl(0, 0.135, 0.039, 0.022, 0.018, color, g).rotation.x = 0.74;
    } else if (["Yogurt", "Ice cream", "Oats", "Coffee"].includes(p.family)) {
      const h = p.family === "Yogurt" ? 0.136 : 0.194;
      cyl(0, h / 2 - 0.107, 0, 0.079, h, paper, g, 0.066);
      mesh(
        new T.CylinderGeometry(0.08, 0.067, h - 0.008, 32, 1, true, -1.05, 2.1),
        label(p),
        0,
        h / 2 - 0.107,
        0,
        g,
      );
      cyl(0, h - 0.104, 0, 0.084, 0.013, color, g);
    } else if (["Butter", "Cheese", "Pizza"].includes(p.family)) {
      const h = p.family === "Pizza" ? 0.17 : 0.104;
      g.position.y += h / 2 - 0.107;
      box(0, 0, 0, 0.173, h, 0.104, color, g, 0.006);
      mesh(new T.PlaneGeometry(0.17, h - 0.004), label(p), 0, 0, 0.053, g);
    } else if (["Frozen peas", "Fries", "Berries"].includes(p.family)) {
      const bag = new T.BoxGeometry(0.158, 0.224, 0.069, 14, 18, 2);
      const pos = bag.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j),
          y = pos.getY(j),
          z = pos.getZ(j);
        const air = Math.max(0, 1 - (y / 0.109) ** 4);
        pos.setXYZ(
          j,
          x * (1 + 0.035 * Math.sin(y * 42)),
          y + 0.002 * Math.sin(x * 110),
          z *
            (0.09 +
              air * (1.28 - 0.81 * (x / 0.081) ** 2) +
              0.052 * Math.sin(202 * x + 13 * y)),
        );
      }
      bag.computeVertexNormals();
      mesh(bag, label(p), 0, 0.005, 0, g);
      for (const i of [-1, 1])
        box(0, 0.005 + i * 0.108, 0, 0.157, 0.008, 0.009, color, g);
    } else if (p.kind === "can") {
      cyl(0, 0, 0, 0.066, 0.17, color, g);
      for (const dir of [-1, 1])
        cyl(0, 0.086 * dir, 0, 0.068, 0.009, brushed, g);
      mesh(
        new T.CylinderGeometry(0.067, 0.067, 0.16, 20, 1, true, -1.23, 2.46),
        label(p),
        0,
        0,
        0,
        g,
      );
    } else {
      box(0, 0, 0, 0.164, 0.215, 0.091, color, g, 0.007);
      mesh(new T.PlaneGeometry(0.155, 0.204), label(p), 0, 0, 0.046, g);
    }
    return g;
  }
  const stock = makeStock(world, renderer);
  const impulse=impulseDisplay({group,box,cyl,mesh,oval,panel,paint,lumber,metal,brushed,stock,shade});
  const glass = new T.MeshStandardMaterial({
    color: 0x91ceff,
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    roughness: 0.16,
  });
  const frost = glass.clone();
  frost.map = maps.frost;
  frost.bumpMap = maps.frost;
  frost.bumpScale = 0.001;
  frost.opacity = 0.255;
  window.loadShop?.(54,"Filling shelves");
  await new Promise(requestAnimationFrame);
  const doors = [];
  for (const s of counters) {
    const { x, z, angle, width: w, products, kind } = s;
    const g = group(x, 0, z);
    g.rotation.y = angle;
    if(kind==="fish"){seafood({s,g,group,box,cyl,mesh,oval,panel,paint,metal,brushed,stock,shade,rng});continue;}
    if(kind==="flowers"){impulse.flowers(g,s);continue;}
    const produce = kind === "fruit",
      meat = kind === "meat",
      frozen = kind === "frozen" || kind==="beer",
      aisle = kind === "can" || kind === "box";
    const board = meat ? "#762f22" : frozen ? "#174e61" : "#143d2d";
    const h = kind==="flowers"?2.23:produce ? 2.385 : 2.81;
    if(!(produce&&s.angle)){
    box(0, h, -0.14, w + 0.08, 0.51, 0.088, metal, g);
    for (const i of [-1, 1]) {
      cyl(i * w * 0.39, (h + 4.4) / 2, -0.19, 0.014, 4.4 - h, steel, g);
      const face = panel(
        0,
        h,
        -0.14 + 0.047 * i,
        w,
        0.46,
        board,
        [[(produce&&i===-1?counters.find(other=>other.angle===Math.PI&&Math.abs(other.z+1.36-s.z)<.05)?.name??s.name:s.name).toUpperCase(), 0.48, 0.55, "italic 800"]],
        g,
      );
      if (i === -1) face.rotation.y = Math.PI;
    }
    if (produce && s.id<2) poster(0, h + 0.264 + w / 12, -0.14, w, g);
    }
    if (kind === "bread") continue;
    if(["chiller","deli","prepared","pastry","wine","cheesecase"].includes(kind)){
      const ctx={s,g,group,box,cyl,mesh,oval,panel,paint,metal,brushed,stock,shade,rng,lumber,warm};
      if(kind==="wine"||kind==="cheesecase"){specialty(ctx);continue;}
      if(kind==="chiller"){chiller(ctx);mesh(new T.PlaneGeometry(4.8,4.8/4.5), breakfastMat,0,3.605,-.14,g);}
      else {
        department(ctx);
        box(0,1.71,-1.84,w+.08,3.54,.12,lumber[s.id%6],g);
        for(const x of [-1.6,0,1.6])lamp(x,2.29,-.73,g);
      }
      continue;
    }
    if (aisle) {
      for (const dir of [-1, 1])
        for (const d of [-0.36, -7.45]) {
          box(dir * (w * 0.5 - 0.014), 1.28, d, 0.081, 2.56, 0.087, wood, g);
        }
      stock.block.push(box(0, 1.135, -3.91, w - 0.46, 2.27, 7.08, green, g));
      const aisleNumber=1+Math.round((x+13.6)/3.85);
      for(const d of [0,-7.54]){
        const face=group(0,0,d,g);
        if(d<0)face.rotation.y=Math.PI;
        box(0,3.43,0,.64,.65,.061,lumber[4],face);
        panel(0,3.43,.04,.57,.57,"#164331",[["AISLE",.174,.122],["0"+aisleNumber,.604,.641,"italic 800"]],face);
        for(const i of [-1,1])cyl(i*.25,4.102,0,.009,.74,steel,face);
      }
      // Oak boards cap the two shelf runs. Leave room for the suspended signs.
      for(let board=0; board<8; board++) {
        const span=7.06/8;
        box(0,2.29,-7.44+span*(board+.5),w-.13,.055,span-.009,lumber[(board+s.id)%6],g);
      }
      for (const side of [-1, 1]) {
        box(side*(w*.5-.045),2.29,-3.91,.067,.088,7.08,metal,g);
        const rack = group(side * (w * 0.5 - 0.3), 0, -3.91, g);
        rack.rotation.y = (side * Math.PI) / 2;
        for (let row = 0; row <= 5; row++) {
          const level = 0.21 + 0.408 * row;
          stock.block.push(
            box(0, level, 0.157, 7.12, 0.049, 0.317, wood, rack),
          );
          box(0, level + 0.017, 0.32, 7.12, 0.028, 0.015, metal, rack);
          if (row === 5) continue;
          for (let j = 0; j < 36; j++) {
            const p = products[Math.floor((j * products.length) / 36)];
            const m = unit(
              p,
              rack,
              (j - 17.5) * 0.194,
              level + (kind === "can" ? 0.115 : 0.134),
              0.21,
            );
            stock.add(p, m, side);
          }
        }
        for (const [i, p] of products.entries()) {
          const a = Math.ceil((i * 36) / products.length),
            b = Math.ceil(((i + 1) * 36) / products.length);
          const u = ((a + b) / 2 - 18) * 0.194,
            span = (b - a) * 0.194;
          stock.block.push(
            box(u, 1.046, 0.34, span - 0.018, 0.126, 0.024, steel, rack),
          );
          panel(
            u,
            1.046,
            0.354,
            span - 0.023,
            0.123,
            "#1d2822",
            [
              [p.name, 0.32, 0.4, "bold"],
              [money(p.cents), 0.76, 0.31, "800", "#ffd783"],
            ],
            rack,
          );
        }
      }
      stock.block.push(box(0, 1.35, -7.57, w, 2.7, 0.12, wood, g));
      panel(
        0,
        1.65,
        -7.65,
        w - 0.2,
        1.09,
        board,
        [
          [s.name, 0.4, 0.32, "bold"],
          ["SHOP BOTH SIDES", 0.77, 0.098],
        ],
        g,
      ).rotation.y = Math.PI;
    }
    const low = produce || meat;
    stock.block.push(
      box(
        0,
        low ? 0.413 : 1.19,
        low ? 0 : -0.32,
        w,
        low ? 0.826 : 2.38,
        low ? 1.18 : 0.45,
        low ? green : steel,
        g,
      ),
    );
    shade(0, 0.013, 0, w * 1.55, 2.1, g);
    if (low) {
      if (meat) {
        for (let i = -1; i <= 1; i++)
          box(0, 0.396 + i * 0.267, 0.592, w, 0.24, 0.051, wood, g);
        for (let i = -1; i <= 1; i++)
          box(i * (w / 2 - 0.051), 0.448, 0.63, 0.084, 0.9, 0.065, oak, g);
        box(0, 0.845, 0, w + 0.08, 0.083, 1.3, wood, g, 0.014);
        box(0, 1.14, 0.535, w, 0.52, 0.025, glass, g);
        box(0, 1.399, 0, w, 0.012, 1.12, glass, g);
        box(0, 1.36, 0.452, w, 0.024, 0.021, warm, g);
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const level = 0.21 + 0.408 * i;
        stock.block.push(
          box(0, level, 0.21, w, 0.049, 0.79, frozen ? brushed : wood, g),
        );
        box(
          0,
          level + 0.017,
          0.613,
          w,
          0.027,
          0.02,
          frozen ? 0xceeaf0 : metal,
          g,
        );
        if (frozen) box(0, level - 0.036, 0.548, w, 0.015, 0.017, warm, g);
      }
      for (let i = -1; i <= 1; i += 2)
        box((i * w) / 2, 1.217, 0.1, 0.064, 2.39, 0.96, steel, g);
      if (frozen) {
        const door = group(x, 0, z, world);
        door.rotation.y = angle;
        box(0, 1.286, 0.646, w, 2.26, 0.032, frost, door);
        for (const k of [-1, 1])
          box(k * (w / 2 - 0.022), 1.25, 0.618, 0.022, 2.24, 0.028, warm, g);
        for (let j = -1; j <= 1; j++) {
          box((j * w) / 3, 1.24, 0.664, 0.035, 2.28, 0.04, steel, door);
          box(
            (j * w) / 3 + 0.089,
            1.27,
            0.732,
            0.046,
            0.654,
            0.07,
            metal,
            door,
          );
        }
        for (const h of [0.142, 2.392])
          box(0, h, 0.654, w, 0.05, 0.058, steel, door);
        doors.push(door);
      }
    }
    const span = w / products.length;
    for (const p of products) {
      const u = p.u;

      if (produce) {
        crate(g, span, u);
        for (let k = 0; k < 6; k++)
          for (let j = 0; j < 8; j++) {
            const height = 1.019 + k * 0.036 + 0.017 * rng();
            const f = fruit(
              p,
              g,
              u +
                (j - 3.5) * 0.147 +
                0.022 * rng() -
                0.011 +
                (k % 2 ? -0.014 : 0.014),
              height,
              0.435 - k * 0.156 + 0.03 * rng(),
            );
            f.rotation.y = rng() * 4;
            f.rotation.z = rng() * 0.94 - 0.47;
            f.rotation.x = (rng() - 0.5) * 0.78;
            const shadow = shade(
              f.position.x,
              1.076 - f.position.z * 0.231,
              f.position.z,
              0.229,
              0.226,
              g,
            );
            shadow.rotation.x = -Math.PI * 0.5 + 0.227;
            shadow.updateWorldMatrix(true, false);
            shadow.removeFromParent();
            stock.add(p, f, 0, shadow);
          }
        for (const i of [-1, 1])
          box(
            u + i * (span / 2 - 0.016),
            1.01,
            0,
            0.036,
            0.19,
            1.1,
            wood,
            g,
          ).rotation.x = 0.18;
      } else if (meat) {
        box(u, 0.91, 0, span - 0.11, 0.051, 0.98, steel, g);
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 15; i++) {
            const a = (i / 15) * Math.PI * 2;
            oval(
              u + sign * (0.558 + 0.06 * Math.sin(a)),
              0.966,
              0.398 + 0.05 * Math.cos(a),
              0.018,
              0.012,
              0.06,
              i % 2 ? 0x536e25 : 0x829837,
              g,
            ).rotation.y = a;
          }
        }
        const map = paint(512, 512, (c) =>
          c.drawImage(
            meatImage,
            (p.i * meatImage.width) / 3 + 3,
            0,
            meatImage.width / 3 - 6,
            meatImage.height,
            0,
            0,
            512,
            512,
          ),
        );
        const steak = new T.MeshStandardMaterial({ map, roughness: 0.36 });
        const profile = new T.Shape();
        const radii = [
          [0.115, 0.159],
          [0.096, 0.113],
          [0.114, 0.149],
        ][p.i];
        for (let k = 0; k <= 40; k++) {
          const a = (k * Math.PI) / 20,
            r = 1 + 0.079 * Math.cos(3 * a + p.i) + 0.03 * Math.sin(5 * a);
          const x = radii[0] * r * Math.cos(a),
            y = radii[1] * r * Math.sin(a);
          if (k) profile.lineTo(x, y);
          else profile.moveTo(x, y);
        }
        const shape = new T.ExtrudeGeometry(profile, {
          depth: 0.053,
          bevelThickness: 0.008,
          bevelSize: 0.005,
          bevelSegments: 2,
        });
        const { uv, position } = shape.attributes;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(
            i,
            0.5 + position.getX(i) * 3.82,
            0.5 + position.getY(i) * 2.76 + position.getZ(i) * 0.27,
          );
        }
        for (let j = -2; j <= 2; j++)
          for (const d of [-0.22, 0.19]) {
            const cut = group(u + j * 0.254, 0.976, d, g);
            cut.rotation.y = (rng() - 0.5) * 0.24;
            mesh(shape, steak, 0, -0.031, 0, cut).rotation.x = -Math.PI * 0.5;
            stock.add(p, cut);
          }
      } else {
        const n = Math.max(1, Math.floor(span / 0.19));
        for (let row = 0; row < 5; row++)
          for (let j = 0; j < n; j++)
            stock.add(
              p,
              unit(
                p,
                g,
                u + (j - (n - 1) / 2) * 0.184,
                (p.kind === "can" ? 0.325 : 0.344) + row * 0.408,
                0.465,
              ),
            );
      }
      if (!low)
        for (let row = 0; row < 5; row++)
          shade(u, 0.237 + row * 0.408, 0.453, span * 1.35, 0.38, g);
      if (produce) {
        stock.block.push(
          box(u, 0.858, 0.712, 0.642, 0.23, 0.041, lumber[2], g, 0.009),
        );
        panel(
          u,
          0.858,
          0.734,
          0.61,
          0.201,
          "#252621",
          [
            [p.name, 0.32, 0.334, "italic bold"],
            [money(p.cents), 0.748, 0.28, "italic bold", "#ffe2ab"],
          ],
          g,
        );
        continue;
      }
      if (aisle){
        stock.block.push(box(u,1.046,.637,span-.005,.116,.026,steel,g));
        panel(u,1.046,.653,span-.008,.11,"#183127",[[p.name,.285,.238,"bold"],[money(p.cents),.72,.31,"800","#ffe2ab"]],g);
        continue;
      }
      const ht = meat ? 0.895 : 1.055;
      stock.block.push(
        box(u, ht, 0.67, span * 0.92, 0.17, 0.035, steel, g, 0.006),
      );
      panel(
        u,
        ht,
        0.692,
        span * 0.9,
        0.159,
        "#1d2822",
        [
          [p.name, 0.33, 0.41, "bold"],
          [money(p.cents), 0.753, 0.29, "800", "#ffd783"],
        ],
        g,
      );
    }
  }
  for (const p of counters[3].products) {
    for (const m of loaves.filter((m) => m.name === p.name)) stock.add(p, m);
  }
  // Bakery millwork and a pair of steel deck ovens.
  for (const s of [-1, 1]) {
    const oven = group(s * 1.84, 0, -1.47);
    box(0, 1.19, 0, 1.66, 2.38, 0.27, brushed, oven, 0.028);
    for (let i = 0; i < 3; i++) {
      const y = 1.13 + i * 0.46;
      box(0, y, 0.153, 1.55, 0.411, 0.051, steel, oven, 0.022);
      box(-0.09, y, 0.186, 1.26, 0.314, 0.026, 0x231e18, oven, 0.009);
      box(-0.09, y - 0.118, 0.203, 1.2, 0.009, 0.009, warm, oven);
      box(-0.09, y + 0.139, 0.236, 1.26, 0.036, 0.066, brushed, oven, 0.008);
      for (let j = 0; j < 2; j++)
        cyl(
          0.652,
          y + 0.076 - 0.152 * j,
          0.19,
          0.046,
          0.069,
          metal,
          oven,
        ).rotation.x = Math.PI / 2;
    }
    box(s * 2.965, 1.051, -1.45, 0.755, 0.062, 0.36, wood);
    for (let j = 0; j < 4; j++) {
      const x = s * (2.736 + 0.153 * j);
      const board = group(x, 1.082, -1.426);
      cyl(0, 0.122, 0, 0.064, 0.243, 0xe5cc97, board);
      cyl(0, 0.254, 0, 0.067, 0.028, wood, board);
      panel(
        0,
        0.124,
        0.066,
        0.094,
        0.069,
        "#30402d",
        [[["RYE", "OATS", "WHEAT", "FLOUR"][j], 0.5, 0.29, "bold"]],
        board,
      );
    }
  }
  for (const x of [-0.54, 0.54]) box(x, 1.9, -1.71, 1.07, 3.8, 0.07, lumber[3]);
  checkoutLanes({lanes,group,box,cyl,mesh,oval,panel,paint,metal,brushed,steel,wood,lumber,shade,still,rng,green,belt});
  // Warm timber trusses, a glazed clerestory and the produce water tower.
  const tower = group(19.18, 0, 14.99);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(i * 0.417, 1.15, j * 0.417, 0.105, 2.4, 0.105, oak, tower);
  for (const i of [-1, 1]) {
    box(0, 1.17, 0.423, 0.075, 1.86, 0.081, wood, tower).rotation.z = i * 0.49;
    box(0.423, 1.17, 0, 0.081, 1.86, 0.075, wood, tower).rotation.x = i * 0.49;
  }
  cyl(0, 2.93, 0, 0.946, 1.46, wood, tower);
  for (let j = 0; j < 4; j++)
    cyl(0, 2.24 + j * 0.451, 0, 0.966, 0.054, steel, tower);
  cyl(0, 3.911, 0, 0.05, 0.569, green, tower, 1.13);
  for (let j = 0; j < 4; j++) {
    const k = (j * Math.PI) / 2;
    panel(
      0.97 * Math.sin(k),
      2.95,
      0.97 * Math.cos(k),
      1.25,
      0.78,
      "#f1deb3",
      [
        ["HOLY", 0.31, 0.41, "bold", "#124331"],
        ["FOODS", 0.71, 0.37, "bold", "#124331"],
      ],
      tower,
    ).rotation.y = k;
  }
  shade(19.18, 0.013, 14.99, 3.1, 3.1);
  tile.repeat.set(45, 35);
  box(
    0,
    -0.061,
    15.2,
    45,
    0.12,
    35,
    new T.MeshStandardMaterial({
      map: maps.floor,
      roughness: 0.37,
      bumpMap: maps.floor,
      bumpScale: 0.0012,
    }),
  ).castShadow = false;
  const sky = new T.MeshBasicMaterial({
    map: paint(128, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#a8c9ea");
      g.addColorStop(1, "#f3fcff");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 256);
    }),
  });
  for (const side of [-1, 1]) {
    const pane = group(22.21 * side, 2.47, 15.36);
    pane.rotation.y = (side * -Math.PI) / 2;
    mesh(
      new T.PlaneGeometry(34.9, 4.21),
      streetMat,
      0,
      0,
      0.02,
      pane,
    ).castShadow = false;
    for (let i = 0; i < 18; i++)
      box(-17.45 + i * 2.05, 0, 0.059, 0.067, 4.24, 0.083, steel, pane);
    for (const y of [-1.48, 0.21, 1.58])
      box(0, y, 0.062, 34.9, 0.068, 0.084, steel, pane);
  }
  for (const i of [-1, 1]) {
    box(i * 22.51, 2.4, 15.2, 0.23, 5.4, 35.5, paper).castShadow = false;
    box(0, 2.4, 15.2 + i * 17.41, 45, 5.4, 0.12, 0xd1ae85).castShadow = false;
    box(i * 13.7, 4.76, 15.2, 17.6, 0.15, 34.9, paper).castShadow = false;
    box(i * 2.5, 5.36, 15.2, 5.22, 0.058, 35.5, sky).rotation.z = -i * 0.22;
  }
  for (let z = -2; z < 33; z += 2.25) {
    box(0, 4.49, z, 45, 0.14, 0.19, lumber[4]).castShadow = false;
    for (const i of [-1, 1]) {
      box(i * 2.5, 5.14, z, 5.27, 0.14, 0.14, steel).rotation.z = -i * 0.22;
      box(i * 4.99, 4.42, z, 0.17, 0.22, 2.34, steel);
      for(const x of [7.6,13.1,18.6]){lamp(i*x,3.48,z);box(i*x,4.29,z,2.51,.045,.112,warm);}
      box(i * 2.95, 4.36, z, 2.54, 0.034, 0.105, warm);
    }
  }
  for (let x = -22; x <= 22; x += 2)
    box(x, 4.57, 15.2, 0.092, 0.121, 35, lumber[3]);
  shelf(-7, -1.69, 0, 6.14);
  panel(8.7, 2.56, 32.24, 4.95, 1.2, "#174332", [
    ["SELF CHECKOUT", 0.31, 0.31, "bold"],
    ["CLOSED   /   PLEASE USE LANES 1 – 4", 0.73, 0.14, "800", "#ffc977"],
  ]).rotation.y = Math.PI;
  plantings({ still, mesh, cyl, paint, group, metal, box, wood, shade });
  window.loadShop?.(72,"Meeting the team");
  await new Promise(requestAnimationFrame);
  const staff = await makeStaff(world, {
    panel,
    box,
    cyl,
    metal,
    wood,
    warm,
    paint,
    rng,
    group,
    mesh,
    oval,
  });
  const shoppers = await makeShoppers({
    stock,
    world,
    group,
    mesh,
    oval,
    cyl,
    paint,
    shade,
    maps,
  });
  staff.dress(maps);
  stock.build();
  return {
    ...stock,
    kitchen:kitchen({renderer,world,mesh,group,box,cyl,shade,paint,metal,lumber,maps,panel,oval}),
    doors,
    staff,
    shoppers,
    dress: (root) => tailor(root, maps),
  };
}
