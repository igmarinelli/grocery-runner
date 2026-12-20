// Dimensions in metres. Work from the far end of the worktop towards
// the bag. In each column fill the two outside places before the middle.
export const bagPosition = { x: -0.59, z: 0.13 };
const maxHeight = 0.24;
const smooth = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function unpackLayout(sizes) {
  const count = sizes.length;
  const cols = Math.ceil(Math.sqrt(count)),
    rows = Math.ceil(count / cols);
  const interval = Math.min(0.287, 2.25 / Math.max(1, count - 1));
  const flight = interval * 1.7;
  const objects = sizes.map(({ x: w, y: h, z: d }, i) => {
    const col = Math.floor(i / rows);
    const n = Math.min(rows, count - col * rows);
    const k = i % rows,
      row = k % 2 === 0 ? k / 2 : n - (k + 1) / 2;
    const x = -0.106 + (cols - col - 1) * 0.296;
    const z = bagPosition.z + (row - (n - 1) / 2) * 0.299;
    const scale = Math.min(1, 0.19 / w, maxHeight / h, 0.149 / d);
    return {
      x,
      z,
      scale,
      width: w * scale,
      height: h * scale,
      depth: d * scale,
      shadeWidth: Math.min(0.212, Math.max(0.09, w * scale * 1.34)),
      shadeDepth: Math.min(0.17, Math.max(0.079, d * scale * 1.36)),
      at: i * interval,
      flight,
    };
  });
  return { objects, duration: objects.at(-1).at + flight + 0.54, cols, rows };
}
export function unpackPose(slot, seconds, cam) {
  const u = Math.min(1, Math.max(0, (seconds - slot.at) / slot.flight));
  const lift = smooth(u, 0, 0.26),
    travel = smooth(u, 0.26, 0.72),
    land = smooth(u, 0.72, 1);
  // Stay inside the mouth of the bag until the entire package has cleared
  // both handles. Delay the descent until directly over the empty spot.
  const bottom =
    0.022 + 0.417 * lift - 0.437 * land + 0.041 * Math.sin(Math.PI * travel);
  // Approach each slot along its camera ray; a vertical drop alone would
  // project over the row behind or the next column in a perspective view.
  const approach = smooth(travel, 0, 0.69);
  // Use one common swept volume for every package, however short. The
  // projected maximum box then encloses every possible mixed basket too.
  const fraction = (bottom - 0.002) / (cam.y - 0.002 - maxHeight / 2);
  return {
    x:
      bagPosition.x +
      (slot.x - bagPosition.x + (cam.x - slot.x) * fraction) * travel,
    z:
      bagPosition.z +
      (slot.z - bagPosition.z + (cam.z - slot.z) * fraction) * approach,
    y: bottom + slot.height / 2,
    yaw: 0.18 * (1 - travel) + 0.057 * Math.sin(2 * Math.PI * travel),
    shadow: smooth(land, 0.84, 1),
    visible: u > 0,
    landed: u === 1,
  };
}
export function unpackLens(layout, aspect, progress) {
  const { cols, rows } = layout;
  const radius = Math.max(1.86 + rows * 0.285, (1.59 + cols * 0.48) / aspect);
  const distance = radius * (1 + 0.045 * (1 - progress));
  const theta = (75 * Math.PI) / 180;
  const x = -0.262 + (cols - 1) * 0.103;
  return {
    x,
    y: 0.16 + distance * Math.sin(theta),
    z: 0.13 + distance * Math.cos(theta),
    targetY: 0.16,
    targetZ: 0.13,
  };
}
