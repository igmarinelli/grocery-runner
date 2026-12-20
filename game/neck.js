import * as T from "three";

// Rotate at the base of the skull. The chin follows the head, the throat
// shares that motion and the seam at the collar is fixed to the torso.
export function neck(surface, accessories, pivot, collar, jaw) {
  const parent = surface.parent;
  const root = new T.Bone(),
    head = new T.Bone();
  parent.add(root);
  root.add(head);
  head.position.copy(pivot);
  parent.updateWorldMatrix(true, true);
  head.attach(accessories);
  const g = surface.geometry,
    p = g.attributes.position;
  const weights = [],
    joints = [];
  for (let i = 0; i < p.count; i++) {
    const amount =
      collar === undefined
        ? g.attributes.uv.getX(i)
        : T.MathUtils.smoothstep(p.getY(i), collar, jaw);
    joints.push(0, 1, 0, 0);
    weights.push(1 - amount, amount, 0, 0);
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const body = new T.SkinnedMesh(g, surface.material);
  body.name = surface.name;
  surface.removeFromParent();
  parent.add(body);
  parent.updateWorldMatrix(true, true);
  body.bind(new T.Skeleton([root, head]));
  head.userData.surface = body;
  return head;
}

// A front portrait has no valid UVs behind the ears. Blend in the actual
// skin, hair and uniform colours in bind space. This also covers the narrow
// triangle where the two sides of the portrait meet at the back of the head.
// [skin, hair, nape hairline, shirt colour, shirt collar height]
const finish = {
  Frank: [0xd79c75, 0x65564d, 0.624],
  Sofia: [0xc77d58, 0x352320, 0.596],
  Sunny: [0xe6a681, 0x552d22, 0.601],
  Max: [0xde9d78, 0x281a16, 0.615],
  Leon: [0x964926, 0x271815, 1.596, 0xf5dac7, 1.469],
  Joy: [0xb45d37, 0x291a18, 1.54, 0xbda08d, 1.438],
  Runner: [0xe2a581, 0x41271f, 0.519],
};
export function shadeNape(surface, name) {
  const pos = surface.geometry.attributes.position;
  const [tone, hair, cut, uniform, collar] = finish[name];
  const skin = new T.Color(tone),
    roots = new T.Color(hair);
  const shirt = new T.Color(uniform),
    strap = new T.Color(0x134834);
  const out = [],
    c = new T.Color();
  const smooth = T.MathUtils.smoothstep;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const rear = 1 - smooth(z, -0.02, 0.054);
    const edge =
      cut +
      0.016 * smooth(z, -0.123, -0.008) +
      0.004 * Math.sin(114 * x) +
      0.002 * Math.sin(292 * x);
    const fade = smooth(y, edge - 0.025, edge + 0.025);
    c.copy(skin).lerp(roots, fade);
    c.multiplyScalar(
      0.94 +
        0.068 * Math.cos(x * 40 + y * 15) +
        0.025 * Math.cos(x * 145 + y * 71),
    );
    let coverage = rear;
    if (uniform) {
      const cloth = 1 - smooth(y, collar - 0.012, collar + 0.003);
      c.lerp(shirt, cloth).lerp(strap, smooth(collar - y, 0.216, 0.235));
      c.multiplyScalar(1 + cloth * 0.048 * Math.sin(x * 76 + y * 23));
      coverage = Math.max(rear, cloth * (1 - smooth(z, 0.014, 0.078)));
    }
    if (name === "Runner")
      coverage *= smooth(y, 0.441, 0.468) * (1 - smooth(z, -0.021, 0.003));
    out.push(c.r, c.g, c.b, coverage);
  }
  surface.geometry.setAttribute(
    "napeTint",
    new T.Float32BufferAttribute(out, 4),
  );
  const m = surface.material;
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, renderer) => {
    compile.call(m, s, renderer);
    // Evaluate narrow apron straps per fragment to keep their edges
    // continuous over the comparatively wide triangles on the shoulders.
    const straps = uniform
      ? `
      float below = ${collar} - shoulderPoint.y;
      float band = abs(abs(shoulderPoint.x) - (0.082 + below * .205));
      float strap = (1.0 - smoothstep(.014,.017,band)) *
        smoothstep(.001,.019,below) * (1.0 - smoothstep(.215,.231,below));
      vec3 canvas = vec3(.0065,.063,.034) + .018 * smoothstep(.011,.013,band);
      finishColor = mix(finishColor,canvas,strap);
    `
      : "";
    const varyings = "varying vec4 backTone; varying vec2 shoulderPoint;\n";
    s.vertexShader =
      "attribute vec4 napeTint; " +
      varyings +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nbackTone=napeTint; shoulderPoint=position.xy;",
      );
    s.fragmentShader =
      varyings +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec3 finishColor = backTone.rgb;
      ${straps}
      diffuseColor.rgb=mix(diffuseColor.rgb,finishColor,backTone.a);`,
      );
  };
}
