import * as T from "three";
import atlas from "./assets/Materials.png";

export async function makeOrchard({
  paint,
  group,
  mesh,
  cyl,
  oval,
  box,
  wood,
  world,
  rng,
}) {
  const sheet = await new T.ImageLoader().loadAsync(atlas);
  function swatch(i, strip = 0) {
    const map = paint(512, i < 6 ? 336 : 172, (c, w, h) => {
      const x = (i % 3) * 512 + 4,
        y = Math.floor(i / 3) * 341 + 5;
      c.drawImage(sheet, x, y + strip * 82, 504, i < 6 ? 331 : 160, 0, 0, w, h);
    });
    map.anisotropy = 8;
    return map;
  }
  const lumber = Array.from({ length: 9 }, (_, i) => {
    const map = swatch(6 + Math.floor(i / 3), i % 3);
    return new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.0018,
      roughness: 0.65,
    });
  });
  wood.map = lumber[0].map;
  wood.bumpMap = wood.map;
  wood.bumpScale = 0.0018;
  function crate(parent, span, u) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const face = box(
          u,
          0.155 + 0.163 * i,
          0.602 * side,
          span - 0.012,
          0.156,
          0.06,
          lumber[(i + Math.round(Math.abs(u) * 3)) % 6],
          parent,
          0.007,
        );
        face.rotation.z = (rng() - 0.5) * 0.004;
        for (const end of [-1, 1]) {
          cyl(
            u + end * (span / 2 - 0.078),
            face.position.y,
            side * 0.634,
            0.009,
            0.005,
            0x423329,
            parent,
          ).rotation.x = Math.PI / 2;
        }
      }
      box(
        u,
        0.844,
        side * 0.61,
        span - 0.008,
        0.072,
        0.118,
        lumber[4],
        parent,
        0.008,
      );
      box(
        u,
        0.948,
        side * 0.567,
        span - 0.03,
        0.101,
        0.042,
        lumber[2],
        parent,
        0.005,
      );
      box(
        u,
        0.996,
        side * 0.568,
        span - 0.025,
        0.017,
        0.05,
        lumber[6],
        parent,
        0.003,
      );
    }
    for (let i = -1; i <= 1; i++)
      box(
        u,
        1.015 - i * 0.078,
        i * 0.34,
        span - 0.04,
        0.108,
        0.352,
        lumber[i + 4],
        parent,
      ).rotation.x = 0.227;
  }
  const surfaces = new Map();
  const profile = {
    Apples: [
      [0, -0.045],
      [0.018, -0.056],
      [0.036, -0.055],
      [0.053, -0.04],
      [0.066, -0.012],
      [0.07, 0.012],
      [0.065, 0.035],
      [0.053, 0.052],
      [0.036, 0.059],
      [0.023, 0.056],
      [0.012, 0.045],
      [0.006, 0.037],
      [0, 0.035],
    ],
    Pear: [
      [0, -0.065],
      [0.024, -0.067],
      [0.052, -0.053],
      [0.064, -0.026],
      [0.061, -0.005],
      [0.045, 0.027],
      [0.032, 0.053],
      [0.029, 0.075],
      [0.02, 0.089],
      [0, 0.088],
    ],
    Potato: [[0,-.076],[.029,-.073],[.046,-.06],[.055,-.032],[.058,.002],[.051,.045],[.038,.067],[.021,.075],[0,.077]],
    Onion: [[0,-.061],[.022,-.059],[.056,-.045],[.067,-.02],[.068,.011],[.055,.041],[.03,.057],[.012,.071],[0,.072]],
    Stone: [[0,-.067],[.033,-.054],[.06,-.029],[.067,.003],[.06,.04],[.044,.056],[.024,.059],[.009,.05],[0,.046]],
    Lemon: [
      [0, -0.076],
      [0.013, -0.071],
      [0.024, -0.059],
      [0.043, -0.043],
      [0.054, -0.02],
      [0.057, 0],
      [0.054, 0.02],
      [0.043, 0.044],
      [0.025, 0.06],
      [0.01, 0.073],
      [0, 0.074],
    ],
    Orange: [
      [0, -0.065],
      [0.029, -0.061],
      [0.053, -0.044],
      [0.065, -0.022],
      [0.07, 0],
      [0.066, 0.022],
      [0.052, 0.044],
      [0.026, 0.062],
      [0, 0.064],
    ],
  };
  function fruit(p, parent, x, y, z) {
    const g = group(x, y, z, parent);
    const kind = p.family;
    if (!surfaces.has(p)) {
      const variant={
        "Gala apple":["Apples",1,0xffdb94],Honeycrisp:["Apples",1,0xffd2a4],"Pink Lady":["Apples",1,0xffbed9],
        Mandarin:["Orange",4,0xffcf84],"Blood orange":["Orange",4,0xfd8569],Tangerine:["Orange",4,0xffbc41],
        Potato:["Potato",5,0xbf9665],"Red onion":["Onion",2,0xb4659b],"Yellow onion":["Onion",2,0xe2ba77],
        Nectarine:["Stone",1,0xffaa78],Apricot:["Stone",2,0xffad6b],"Asian pear":["Apples",5,0xf6d9a1],
        Tomato:["Orange",1,0xe73923],Avocado:["Pear",0,0x537333], Lime:["Lemon",0,0xbedd48], Plum:["Stone",1,0xa063ac], Peach:["Stone",2,0xf79363],Grapefruit:["Orange",4,0xffeeee]}[kind];
      const map = swatch(variant?variant[1]:p.station * 3 + p.i);
      if(kind.includes("onion") || kind==="Potato" || variant?.[0]==="Stone"){
        const c=map.image.getContext("2d");
        const soil=kind==="Potato",onion=kind.includes("onion");
        c.fillStyle=soil?"#fbeedbdb":onion?"#fff1ecf3":"#fff1ddc2";
        c.fillRect(0,0,512,336);
        if(onion){
          for(let j=0;j<93;j++){
            c.fillStyle=j%3?"#fffae92b":"#73244029";
            c.fillRect(j*5.56,0,1.3+Math.sin(j)*.8,336);
          }
        } else for(let j=0;j<4550;j++){
          c.fillStyle=soil&&j%173===0?"#692f10aa":j%3?"#99331128":"#fff7dd61";
          c.beginPath();
          c.arc((j*111.08)%512,(j*73.373)%336,soil&&j%173===0?3.7:1.04,0,Math.PI*2);
          c.fill();
        }
      }
      const mat = new T.MeshStandardMaterial({
        map,
        color:variant?variant[2]:0xffffff,
        bumpMap: map,
        bumpScale: 0.0008,
        roughness: kind === "Apples" ? 0.246 : 0.42,
        vertexColors: true,
      });
      const curve = new T.SplineCurve(
        profile[variant?variant[0]:kind].map(([r, h]) => new T.Vector2(r, h)),
      );
      const geo = new T.LatheGeometry(curve.getPoints(24), 32);
      const pos = geo.attributes.position,
        colors = [];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          z = pos.getZ(i),
          y = pos.getY(i);
        const t = Math.atan2(x, z);
        const seam = variant?.[0]==="Stone" && z>0 ? .109*Math.exp(-t*t*27) : 0;
        const lobe = kind==="Potato" ? Math.cos(74*y+2*t)*.045+Math.sin(4*t+92*y)*.025 : Math.sin(t*5+.42)*.024-seam;
        pos.setXYZ(
          i,
          x * (1 + lobe),
          y + Math.abs(y) * lobe * 1.95 * Math.min(1, Math.hypot(x, z) * 24),
          z * (1 + lobe),
        );
        const ao = 0.39 + 0.61 * T.MathUtils.smoothstep(y, -0.06, 0.023);
        colors.push(ao, ao*(1-2*seam), ao*(1-3*seam));
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      surfaces.set(p, { geo, mat });
    }
    const { geo, mat } = surfaces.get(p);
    const body = mesh(geo, mat, 0, 0, 0, g);
    body.scale.set(
      0.93 + 0.097 * rng(),
      0.94 + 0.14 * rng(),
      0.93 + 0.09 * rng(),
    );
    if(kind==="Potato"){body.scale.set(.86,.99,.73);body.rotation.z=1.55;}
    if(kind.includes("onion")){
      body.scale.y*=.87;
      cyl(0,.061,0,.006,.02,0xc1aa81,g,.019);
      cyl(0,.073,0,.004,.012,0x956f4e,g,.006);
    }
    if(["Apricot","Tangerine","Mandarin"].includes(kind))body.scale.multiplyScalar(.83);
    if(kind==="Tomato"){
      body.scale.y*=.87;
      for(let j=0;j<5;j++) oval(.014*Math.sin(j*1.257),.054,.014*Math.cos(j*1.257),.006,.004,.021,0x3a7529,g).rotation.y=j*1.257;
    }
    if(kind==="Lime"||kind==="Plum") body.scale.multiplyScalar(.83);
    if (kind === "Apples" || kind === "Pear" || p.station===32 || kind==="Asian pear") {
      const tip = kind === "Pear" ? 0.098 : 0.054;
      cyl(0, tip, 0, 0.0027, 0.043, 0x583415, g, 0.0043).rotation.z = 0.28;
      if (rng() < 0.21)
        oval(
          0.014,
          tip + 0.019,
          0,
          0.027,
          0.0026,
          0.01,
          0x406625,
          g,
        ).rotation.z = 0.31;
    }
    return g;
  }
  for (const z of [7.81,13.48,19.26,25.16]) {
    const light = new T.PointLight(0xfff0d7, 4.2, 3.8, 2);
    light.position.set(15.75, 2.77, z);
    world.add(light);
  }
  return { fruit, crate, lumber };
}
