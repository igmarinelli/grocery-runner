import { isBasketOpen, openPitch, carryThreshold } from "./basket-look.js";
import * as T from "three";

// Move the hand closer than the raised rim while retaining the original
// apparent size. Fit the actual mesh to the right of the basket, including
// off-centre stems, handles and wrapping. This runs only on pickup.
const gripDepth = 0.375;
function fitProduct(m, spin, hands, slotScale) {
  const halfY = Math.tan((hands.fov * Math.PI) / 360);
  const halfX = halfY * hands.aspect;
  const point = new T.Vector3(),
    local = new T.Matrix4();
  m.updateWorldMatrix(true, true);
  const basis = new T.Matrix4()
    .makeRotationY(slotScale ? 0 : 0.27)
    .multiply(new T.Matrix4().makeRotationFromQuaternion(spin))
    .multiply(m.matrixWorld.clone().invert());
  let x = 0,
    y = 0,
    z = 0;
  m.traverseVisible((part) => {
    if (!part.isMesh) return;
    const pos = part.geometry.attributes.position;
    local.multiplyMatrices(basis, part.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(local);
      const depth = Math.abs(point.z);
      x = Math.max(x, Math.abs(point.x) + (slotScale ? 0 : halfX * depth));
      y = Math.max(y, Math.abs(point.y) + halfY * depth);
      z = Math.max(z, depth);
    }
  });
  if (slotScale) return Math.min(slotScale, 0.042 / x, 0.0295 / z);
  return Math.min(
    gripDepth / 0.554,
    (0.24 * halfX * gripDepth) / x,
    (0.5 * halfY * gripDepth) / y,
    0.067 / z,
  );
}

// The shop and the foreground basket use separate camera projections. Transform
// the pose into the receiving camera so the loaf leaves the same spot onscreen.
export function makeMotion({
  camera,
  hands,
  basket,
  world,
  held,
  renderer,
  compact = false,
}) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const normalFov = () => Math.max(52, Math.min(79, 61 / camera.aspect));
  let flight = null,
    lift = 0,
    bounce = 0,
    rush = 0,
    pace = 0,
    stride = 0,
    step = 0,
    lean = 0;
  let threshold = openPitch,
    basketOpen = false,
    opening = 0,
    carry = 0;
  const from = new T.Vector3(),
    facing = new T.Quaternion(),
    temp = new T.Quaternion();
  const origin = new T.Vector3(),
    rotation = new T.Quaternion();

  function reset(intro) {
    if (flight) land();
    threshold = openPitch;
    basketOpen = false;
    carry = 0;
    opening = intro && !reduced.matches ? 1 : 0;
    origin.copy(camera.position);
    rotation.copy(camera.quaternion);
    lift = bounce = rush = pace = stride = step = lean = 0;
  }
  function positionIn(parent, m) {
    m.getWorldPosition(from);
    m.getWorldQuaternion(facing);
    const ratio =
      Math.tan((camera.fov * Math.PI) / 360) /
      Math.tan((hands.fov * Math.PI) / 360);
    if (m.parent === world) {
      camera.worldToLocal(from);
      from.z *= ratio;
      facing.premultiply(temp.copy(camera.quaternion).invert());
    }
    if (parent === world) {
      from.z /= ratio;
      camera.localToWorld(from);
      facing.premultiply(camera.quaternion);
    } else {
      parent.worldToLocal(from);
      facing.premultiply(parent.getWorldQuaternion(temp).invert());
    }
  }
  function transfer(m, parent, end, spin, kind, scale = 1, onLand) {
    if (flight) land();
    if (compact && (parent === held || parent === basket))
      scale = fitProduct(m, spin, hands, parent === basket ? scale : 0);
    if (compact && !basketOpen && parent === held)
      threshold = carryThreshold(camera.rotation.x);
    positionIn(parent, m);
    const acrossRim =
      compact && (parent === basket || m.parent === basket)
        ? {
            source: m.parent,
            point: m.position.clone(),
            orientation: m.quaternion.clone(),
          }
        : null;
    parent.add(m);
    m.material?.emissive?.set(0);
    flight = {
      m,
      end: end.clone(),
      spin: spin.clone(),
      kind,
      scale,
      onLand,
      old: m.scale.x,
      acrossRim,
      t: 0,
    };
    m.position.copy(from);
    m.quaternion.copy(facing);
    if (reduced.matches) land();
  }
  function land() {
    const { m, end, spin, kind } = flight;
    m.scale.setScalar(flight.scale);
    m.position.copy(end);
    m.quaternion.copy(spin);
    if (kind === "return") renderer.shadowMap.needsUpdate = true;
    if (kind === "drop") bounce = 0.023;
    const done = flight.onLand;
    flight = null;
    done?.();
  }
  function animateItem(dt) {
    if (!flight) return;
    const { m, end, spin, kind } = flight;
    const t = (flight.t = Math.min(
      1,
      flight.t + dt / (kind === "drop" ? 0.24 : 0.21),
    ));
    const u = t * t * (3 - 2 * t);
    if (flight.acrossRim) {
      // Both frames move while the basket rises and recentres. Track the
      // source socket, so the departing item never inherits the rim's drift.
      const { source, point, orientation } = flight.acrossRim;
      m.parent.worldToLocal(source.localToWorld(from.copy(point)));
      source.getWorldQuaternion(facing).multiply(orientation);
      facing.premultiply(m.parent.getWorldQuaternion(temp).invert());
    }
    m.scale.setScalar(T.MathUtils.lerp(flight.old, flight.scale, u));
    m.position.lerpVectors(from, end, u);
    m.quaternion.slerpQuaternions(facing, spin, u);
    const arc = 4 * t * (1 - t);
    if (flight.acrossRim) {
      // A raised basket's local +Y points nearly at the camera. Lift away
      // from its side as the item crosses, settling vertically into its slot.
      const timeToSlot = kind === "drop" ? 1 - t : t;
      const rise =
        0.072 * Math.sin(Math.PI * timeToSlot) ** 2 * (1 - timeToSlot) * 2;
      if (kind === "drop") m.position.y += rise;
      else m.position.z += rise;
    } else if (kind === "drop") {
      m.position.y += arc * 0.101;
      m.position.z += arc * 0.046;
    } else if (kind === "pick") {
      m.position.y += arc * 0.092;
    } else m.position.y += arc * 0.07;
    if (t === 1) land();
  }
  function speed(dt, moving, sprint, crouch) {
    const target = moving ? (crouch ? 1 : sprint ? 5.05 : 2.48) : 0;
    pace = T.MathUtils.damp(pace, target, target > pace ? 17 : 28, dt);
    return pace;
  }
  function update(dt, now, pos, pitch, yaw, air, walked, sideways) {
    const quiet = reduced.matches;
    const velocity = walked / Math.max(0.001, dt);
    stride = T.MathUtils.damp(stride, Math.min(1, velocity / 2), 13, dt);
    rush = T.MathUtils.damp(
      rush,
      T.MathUtils.smoothstep(velocity, 2.52, 4.92),
      9,
      dt,
    );
    lean = T.MathUtils.damp(lean, sideways * stride, 10, dt);
    step += walked * (5.34 - rush * 1.35);
    const sway = quiet ? 0 : stride * Math.sin(step * 0.5),
      bob = quiet ? 0 : stride * Math.sin(step);
    const fov = normalFov() + (quiet ? 0 : rush * 3.4);
    if (Math.abs(camera.fov - fov) > 0.002) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(pos);
    camera.position.y += air + bob * (0.008 + 0.004 * rush);
    camera.rotation.set(pitch, yaw, quiet ? 0 : -lean * 0.006, "YXZ");
    opening = Math.max(0, opening - dt / 0.38);
    if (opening > 0) {
      const blend = opening * opening * (3 - 2 * opening);
      camera.position.lerp(origin, blend);
      camera.quaternion.slerp(rotation, blend);
    }
    camera.updateMatrixWorld();
    const carrying = compact && held.children.length > 0;
    // Latch the entry threshold through the drop. Otherwise stowing an
    // item at a shallow pitch would close the basket on the next frame.
    if (!basketOpen) {
      // Keep the drop gesture short even after looking up from a low shelf.
      threshold = carrying ? Math.max(threshold, carryThreshold(pitch)) : openPitch;
    }
    const wasOpen = basketOpen;
    basketOpen = compact && isBasketOpen(wasOpen, pitch, threshold);
    if (wasOpen && !basketOpen && carrying) threshold = carryThreshold(pitch);
    const target = compact
      ? basketOpen
        ? 1
        : T.MathUtils.smoothstep(-pitch, -threshold - 0.20, -threshold) * 0.18
      : T.MathUtils.smoothstep(-pitch, 0.47, 0.91);
    lift = quiet ? target : T.MathUtils.damp(lift, target, 23, dt);
    bounce = T.MathUtils.damp(bounce, 0, 17, dt);
    const off = 1 - lift,
      settle = quiet ? 0 : bounce + air * 0.04;
    basket.position.set(
      (-0.308 + 0.012 * sway - 0.01 * lean) * off,
      -0.132 -
        (0.332 + 0.024 * rush) * off +
        0.009 * bob -
        settle -
        opening * 0.28,
      -0.6 + 0.088 * off,
    );
    basket.rotation.set(
      0.18 + lift * 0.616 + 0.026 * bob,
      0.22 * off,
      (0.035 * sway - 0.014 * lean) * off,
    );
    if (compact) {
      basket.rotation.x += lift * 0.527;
      basket.position.y += lift * 0.074;
      basket.position.z -= lift * 0.117;
    }
    if (compact) {
      const halfWidth = hands.aspect * Math.tan((hands.fov * Math.PI) / 360);
      carry = quiet
        ? Number(carrying)
        : T.MathUtils.damp(carry, Number(carrying), 24, dt);
      // Give a held item the right-hand side. Recenter after stowing so
      // all sixteen pointer targets remain in their normal positions.
      basket.position.x -= lift * carry * 0.092;
      const framing = Math.max(0, 0.221 / (0.9 * halfWidth) - 0.405);
      const aside = Math.max(0.06, 0.129 / (0.37 * halfWidth) - 0.405);
      basket.position.z -= lift * T.MathUtils.lerp(framing, aside, carry);
      held.position.set(
        (0.674 + 0.014 * sway) * halfWidth * gripDepth,
        -0.075 + 0.006 * bob + 0.052 * lift,
        -gripDepth - 0.008 * rush,
      );
    } else
      held.position.set(
        Math.min(0.27, 0.19 * hands.aspect) + 0.012 * sway,
        -0.136 + 0.011 * bob + 0.044 * lift,
        -0.554 - 0.013 * rush,
      );
    held.rotation.y = 0.27 + (quiet ? 0 : Math.sin(now * 0.0018) * 0.04);
    animateItem(dt);
    return { down: compact ? basketOpen : lift > 0.63 && pitch < -0.69, rush };
  }
  function leaveBasket(pitch) {
    basketOpen = false;
    threshold = held.children.length ? carryThreshold(pitch) : openPitch;
  }
  return { reset, transfer, speed, update, leaveBasket };
}
