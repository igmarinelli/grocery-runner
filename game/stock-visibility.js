// Project the four horizontal corners of a shelf group onto a solid aisle
// spine. Cull only if the entire group is behind the same opaque panel.
// The camera and the group must both fit vertically inside its height.
export function behindAisle(eye, bounds, panels) {
  const { min, max } = bounds;
  for (const panel of panels) {
    if (eye.y <= panel.min.y || eye.y >= panel.max.y ||
        min.y <= panel.min.y || max.y >= panel.max.y) continue;
    const plane = (panel.min.x + panel.max.x) / 2;
    if (!(eye.x < plane && plane < min.x || eye.x > plane && plane > max.x)) continue;
    const a = (plane - eye.x) / (min.x - eye.x);
    const b = (plane - eye.x) / (max.x - eye.x);
    const low = min.z - eye.z, high = max.z - eye.z;
    if (eye.z + Math.min(low * a, low * b) > panel.min.z &&
        eye.z + Math.max(high * a, high * b) < panel.max.z) return true;
  }
  return false;
}
