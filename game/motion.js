import {isBasketOpen} from "./basket-look.js";
import * as T from "three";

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
  let basketOpen=false, opening = 0;
  const from = new T.Vector3(),
    facing = new T.Quaternion(),
    temp = new T.Quaternion();
  const origin = new T.Vector3(),
    rotation = new T.Quaternion();

  function reset(intro) {
    if (flight) land();
    basketOpen=false;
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
    positionIn(parent, m);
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
    m.scale.setScalar(T.MathUtils.lerp(flight.old, flight.scale, u));
    m.position.lerpVectors(from, end, u);
    m.quaternion.slerpQuaternions(facing, spin, u);
    const arc = 4 * t * (1 - t);
    if (kind === "drop") {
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
    basketOpen=compact&&isBasketOpen(basketOpen,pitch);
    const target = compact ? (basketOpen ? 1 : T.MathUtils.smoothstep(-pitch,.80,1.07)*.18) : T.MathUtils.smoothstep(-pitch,.47,.91);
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
    held.position.set(
      Math.min(0.27, 0.19 * hands.aspect) + 0.012 * sway,
      -0.136 + 0.011 * bob + 0.044 * lift,
      -0.554 - 0.013 * rush,
    );
    held.rotation.y = 0.27 + (quiet ? 0 : Math.sin(now * 0.0018) * 0.04);
    animateItem(dt);
    return { down: compact ? basketOpen : lift > 0.63 && pitch < -0.69, rush };
  }
  return { reset, transfer, speed, update };
}
