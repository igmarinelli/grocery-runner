import * as T from "three";

// Split the case at the middle. Each panel slides along its own horizontal
// track into the side jamb. The moving parts stay inside the display width.
export function makeCoolerDoor({
  station,
  world,
  group,
  box,
  frost,
  steel,
  metal,
}) {
  const { x, z, angle, width, kind } = station;
  const frame = group(x, 0, z, world);
  frame.rotation.y = angle;
  const half = width / 2;
  const travel = half - 0.098;
  const leaves = [];
  for (const height of [0.145, 2.388]) {
    box(0, height, 0.659, width, 0.058, 0.081, steel, frame);
    box(0, height + 0.008, 0.702, width, 0.01, 0.004, metal, frame);
  }
  for (const side of [-1, 1]) {
    box(side * (half - 0.018), 1.266, 0.648, 0.036, 2.206, 0.073, steel, frame);
    const pane = box(
      (side * half) / 2,
      1.266,
      0.646,
      half,
      2.19,
      0.032,
      frost,
      frame,
    );
    // Crop the concealed part of the glass as it enters the side pocket.
    // Keep UVs on the visible section translating with the pull rail.
    pane.geometry = pane.geometry.clone();
    const uv = pane.geometry.attributes.uv;
    const original = uv.clone();
    const pull = group(0, 0, 0, frame);
    box(side * 0.012, 1.266, 0.719, 0.024, 2.19, 0.052, steel, pull);
    box(side * 0.024, 1.266, 0.745, 0.006, 2.19, 0.005, metal, pull);
    for (const y of [0.943, 1.573])
      box(side * 0.055, y, 0.742, 0.028, 0.034, 0.081, steel, pull, 0.006);
    box(side * 0.055, 1.258, 0.781, 0.034, 0.687, 0.036, metal, pull, 0.01);
    leaves.push({ side, pane, pull, uv, original });
  }
  let elapsed = 0;
  function pose() {
    const slide = travel * T.MathUtils.smoothstep(elapsed, 0, 1);
    const visible = half - slide;
    for (const { side, pane, pull, uv, original } of leaves) {
      pull.position.x = side * slide;
      pane.position.x = side * (slide + visible / 2);
      pane.scale.x = visible;
      for (let j = 0; j < uv.count; j++) {
        uv.setX(
          j,
          ((side < 0 ? slide : 0) + original.getX(j) * visible) / half,
        );
      }
      uv.needsUpdate = true;
    }
  }
  pose();
  return {
    kind,
    get clear() {
      return elapsed === 1;
    },
    reset() {
      elapsed = 0;
      pose();
    },
    update(dt, open) {
      const progress = T.MathUtils.clamp(
        elapsed + ((open ? 1 : -1) * dt) / 0.28,
        0,
        1,
      );
      if (progress === elapsed) return;
      elapsed = progress;
      pose();
    },
  };
}
