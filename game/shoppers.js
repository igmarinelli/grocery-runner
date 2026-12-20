import { makeCaptions } from "./captions.js";
import { restocker } from "./restocker.js";
import { shopperBasket, basketClear } from "./shopper-basket.js";
import { makeCrowd } from "./crowd.js";
import { expressions } from "./expression.js";
import { neck } from "./neck.js";
import { garment,shopperProfile } from "./tailoring.js";
import * as T from "three";
import faces from "./assets/Shoppers.png";
import { clear } from "./paths.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const lines = [
  "Hey, you around here often?",
  "Happy wife, happy life, I guess!",
  "I always forget the one thing I came for.",
  "Oh! Speed shopping today?",
  "Hey dude, save some for the rest of us!",
  "Is there a prize for finishing first?",
  "How ya doing, young man?",
  "Hey honey, your wife must be hungry, huh?",
];
export async function makeShoppers({
  stock,
  world,
  group,
  mesh,
  oval,
  cyl,
  paint,
  shade,
  maps,
}) {
  const portrait = await new T.TextureLoader().loadAsync(faces);
  portrait.colorSpace = T.SRGBColorSpace;
  const skinMap = new T.MeshStandardMaterial({
    map: portrait,
    roughness: 0.78,
  });
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const people = [];
  function batch(g) {
    const parts = new Map();
    for (const o of [...g.children]) {
      if (!o.isMesh) continue;
      o.updateMatrix();
      const geo = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geo.applyMatrix4(o.matrix);
      if (!parts.has(o.material)) parts.set(o.material, []);
      parts.get(o.material).push(geo);
      o.removeFromParent();
    }
    for (const [mat, geos] of parts) {
      const m = mesh(mergeGeometries(geos), mat, 0, 0, 0, g);
      m.castShadow = false;
      geos.forEach((q) => q.dispose());
    }
  }
  const names = ["Frank", "Sofia", "Max"];
  for (let k = 0; k < 3; k++) {
    const person = group(0, 0, 0, world);
    person.name = names[k];
    person.scale.setScalar([1, 0.94, 1.02][k]);
    const sweater = new T.MeshStandardMaterial({
      color: [0x28586a, 0xd16940, 0x3667a9][k],
      map: maps.cotton,
      roughness: 0.91,
    });
    const denim = new T.MeshStandardMaterial({
      map: maps.jeans,
      roughness: 0.96,
    });
    const skin = [0xd99570, 0xc57750, 0xe29b6b][k];
    const centerX = [380, 1096, 1825][k];
    const map = paint(256, 128, (c) =>
      c.drawImage(portrait.image, centerX - 94, 26, 188, 51, 0, 0, 256, 128),
    );
    const hair = new T.MeshStandardMaterial({ map, roughness: 0.79 });
    const knit = sweater.clone();
    knit.color.multiplyScalar(0.72);
    const w = [1.11, 0.88, 1][k];
    const upper = group(0, 0.925, 0, person);
    const head = group(0, 0.681, 0.005, upper);
    oval(0, 0.042, -0.051, 0.123, 0.165, 0.126, hair, head);
    oval(0, 0.132, -0.025, 0.124, 0.071, 0.122, hair, head);
    for(let i=0;i<7;i++){
      const a=i/6-.5;
      oval(a*.171,.159-.13*a*a,.019,.039,.037,.078,hair,head).rotation.z=.39-a*.57;
    }
    if (k === 1) {
      // Gather hair behind the ears and curve the ponytail clear of the collar.
      oval(0, -.047, -.086, .113, .096, .095, hair, head);
      oval(0, .107, -.151, .064, .061, .07, hair, head);
      mesh(new T.TorusGeometry(.045,.009,6,24),knit,0,.097,-.186,head);
      mesh(garment([
        [-.171,.003,.003,-.221],[-.152,.031,.023,-.214],
        [-.103,.052,.044,-.211],[-.025,.062,.047,-.209],
        [.063,.055,.046,-.205],[.102,.045,.039,-.188],
        [.124,.025,.022,-.164],[.132,.003,.003,-.153]
      ],.0028),hair,0,0,0,head);
    }
    if (k === 2) oval(0, 0.443, -0.105, 0.181, 0.099, 0.111, sweater, upper);
    const collar=mesh(garment([[.438,.129,.11],[.446,.122,.11],[.465,.112,.104],[.472,.104,.099],[.471,.079,.065]],0,.0021),knit,0,0,0,upper);
    collar.scale.x=w;
    mesh(garment([[-.113,.204,.149],[-.108,.209,.154],[-.066,.209,.154]],0,.0013),knit,0,0,0,upper).scale.x=w;
    if (k === 2) {
      for (const s of [-1, 1]) {
        const string = new T.CatmullRomCurve3([
          new T.Vector3(s * 0.056, 0.466, 0.072),
          new T.Vector3(s * 0.052, 0.396, 0.145),
          new T.Vector3(s * 0.059, 0.26, 0.162),
        ]);
        mesh(
          new T.TubeGeometry(string, 12, 0.0033, 6, false),
          0xe7d6bd,
          0,
          0,
          0,
          upper,
        );
        cyl(s * 0.059, 0.258, 0.162, 0.004, 0.021, 0xb3a471, upper);
      }
    }
    const torso=garment([[-.087,.199,.146],[-.067,.21,.156],[-.052,.214,.158],[-.036,.208,.153],[-.013,.204,.145],[.023,.189,.132],[.074,.184,.131],[.124,.186,.134],[.17,.191,.139],[.204,.198,.143],[.24,.207,.148],[.29,.217,.151],[.333,.223,.149],[.372,.224,.141],[.394,.215,.132],[.411,.189,.123],[.431,.149,.114],[.448,.112,.103],[.453,.079,.079]],.0042);
    mesh(torso,sweater,0,0,0,upper).scale.x=w;
    sweater.bumpMap=maps.cotton;
    sweater.bumpScale=.0008;
    oval(0, -0.057, 0, 0.182 * w, 0.099, 0.112, denim, upper);
    const limbs = [];
    for (const s of [-1, 1]) {
      oval(0.112 * s, -0.013, 0.003, 0.021, 0.042, 0.022, skin, head);
      const arm = group(s * 0.211 * w, 0.342, 0, upper);
      arm.rotation.z = s * 0.07;
      mesh(garment([[-.491,.035,.038,.09],[-.457,.052,.054,.084],[-.433,.061,.061,.079],[-.409,.057,.058,.07],[-.375,.065,.067,.06],[-.324,.068,.071,.036],[-.287,.073,.075,.015],[-.27,.071,.074,.009],[-.24,.067,.068,.002],[-.216,.066,.073],[-.193,.067,.079],[-.175,.063,.071],[-.16,.068,.082],[-.128,.074,.085],[-.1,.073,.082],[-.063,.078,.09],[0,.077,.089],[.027,.068,.08],[.045,.054,.067],[.052,.034,.05],[.059,.001,.001]],.004),sweater,0,0,0,arm);
      mesh(garment([[-.514,.039,.042,.101],[-.51,.045,.045,.1],[-.462,.048,.054,.083],[-.452,.047,.05,.083]],0,.0014),knit,0,0,0,arm);
      let carry;
      if (s === (k === 1 ? 1 : -1)) {
        carry = shopperBasket({k,s,arm,skin,stock,mesh,oval,group,batch,paint});
      } else {
        oval(0, -0.535, 0.103, 0.038, 0.059, 0.038, skin, arm);
        for (let f = 0; f < 4; f++) {
          oval(
            (f - 1.5) * 0.016,
            -0.582,
            0.108,
            0.01,
            0.038 - Math.abs(1.5 - f) * 0.004,
            0.016,
            skin,
            arm,
          );
        }
        oval(-s * 0.026, -0.528, 0.116, 0.018, 0.042, 0.025, skin, arm);
      }
      const leg = group(s * 0.097 * w, 0.861, 0, person);
      mesh(garment([[-.45,.055,.061],[-.412,.074,.077],[-.371,.079,.081],[-.304,.083,.086],[-.194,.091,.096],[-.07,.095,.104],[-.018,.086,.091],[.032,.073,.079]],.002),denim,0,0,0,leg).scale.x=w;
      const knee = group(0, -0.406, 0, leg);
      mesh(garment([[-.369,.063,.063],[-.331,.068,.077],[-.315,.064,.071],[-.29,.071,.074],[-.252,.066,.069],[-.11,.074,.083],[-.024,.072,.077],[.012,.071,.074],[.046,.058,.066]],.0028),denim,0,0,0,knee);
      oval(
        0,
        -0.378,
        0.04,
        0.077,
        0.064,
        0.149,
        [0x532e21, 0xf2e5ce, 0x1d2121][k],
        knee,
      );
      oval(0, -0.412, 0.041, 0.079, 0.03, 0.152, 0xd2c6ad, knee);
      batch(knee);
      batch(leg);
      batch(arm);
      limbs.push({ arm, leg, knee, s, carry });
    }
    batch(head);
    batch(upper);
    const skinSurface=mesh(shopperProfile(k,centerX),skinMap,0,0,0,upper);
    const gaze=neck(skinSurface,head,new T.Vector3(0,.558,0),.454,.515);
    const shadow = shade(0, 0.008, 0, 1.09, 0.697, person);
    shadow.castShadow = false;
    person.visible = false;
    people.push({ person, upper, head:gaze,pose:expressions(gaze,names[k]), limbs, k });
  }
  const captions = makeCaptions();
  let elapsed = 0,
    until = 0,
    previous = -1;
  const worker=restocker({world,group,mesh,oval,shade,paint,portrait,maps,batch,stock});
  const neighbours = people.map(({person}) => person.position);
  const crowd = makeCrowd(neighbours, basketClear);
  function move(pos,dx,dz,free,staff=[]) {
    crowd.move(pos,dx,dz,free,[...staff,worker.person.position]);
  }
  function reset() {
    worker.reset();
    crowd.reset();
    elapsed = 0;
    until = 0;
    captions.clear();
    for (const p of people) {
      const a = crowd.agents[p.k];
      p.route = a.route;
      p.person.rotation.y = a.heading;
      p.beat = 0;
      p.line = p.k * 2 + Math.floor(Math.random() * 2);
      p.said = false;
      p.person.visible = true;
    }
    if (previous === people[0].line) people[0].line ^= 1;
    previous = people[0].line;
  }
  function update(dt, view, fx, occupied) {
    elapsed += dt;
    crowd.update(dt, view);
    worker.update(dt, view, captions.active(worker.person), neighbours);
    for (const p of people) {
      const { person, head, upper, limbs } = p;
      const a = crowd.agents[p.k];
      const { x: horizontal, z: vertical } = person.position;
      const distance = Math.hypot(view.x - horizontal, view.z - vertical);
      const close =
        distance < 2.1 &&
        clear([view.x, view.z], [horizontal, vertical]);
      const target = a.walking
        ? a.heading
        : close
          ? Math.atan2(view.x - horizontal, view.z - vertical)
          : a.route[4];
      const delta = target - person.rotation.y;
      person.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-7 * dt));
      const beat = p.beat = T.MathUtils.damp(
        p.beat, quiet.matches || !a.walking ? 0 : Math.sin(a.stride), 22, dt
      );
      upper.position.y = 0.925 + 0.014 * Math.abs(beat);
      head.rotation.y = close
        ? T.MathUtils.clamp(
            Math.atan2(
              Math.sin(
                Math.atan2(view.x - horizontal, view.z - vertical) - target,
              ),
              Math.cos(
                Math.atan2(view.x - horizontal, view.z - vertical) - target,
              ),
            ),
            -0.92,
            0.92,
          )
        : 0.18 * Math.cos(elapsed * 2 + p.k * 2);
      const laugh=p.pose(performance.now());
      head.rotation.x = (close ? -0.06 : 0.139)-.083*laugh;
      upper.position.y+=laugh*.011;
      for (const { arm, knee, leg, s, carry } of limbs) {
        if (carry) carry(beat, dt);
        else arm.rotation.x = s * beat * 0.28;
        leg.rotation.x = -s * beat * 0.34;
        knee.rotation.x = Math.max(0, s * beat) * 0.38;
      }
      if (!occupied && close && !p.said && elapsed > until + 1.25 && !captions.active()) {
        p.said = true;
        until = elapsed + 3.1;
        captions.say(lines[p.line], person);
        fx?.shopper(p.line, lines[p.line], p.k);
      }
    }
  }
  return { reset, update, move, people, lines, worker, captions, say: captions.say };
}
