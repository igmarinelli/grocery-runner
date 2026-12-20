import { aisles, restockSpot } from "./aisles.js";
import { basketClear } from "./shopper-basket.js";
import { clear } from "./paths.js";
import { MathUtils } from "three";

const facing = -Math.PI / 2;
const { smoothstep: smooth, damp } = MathUtils;
const shelves = ["Snacks", "Sparkling water"].map((name) =>
  aisles.find((s) => s[0] === name),
);
// Work alternating bays on the outward and return legs. Offset her right
// shoulder along the fixture so she reaches straight into a facing.
export const restockStops = [0, 2, 4, 6, 8, 10, 11, 9, 7, 5, 3, 1].map(
  (index) => {
    const [, , z, , , kind, products] = shelves[Math.floor(index / 6)];
    const bay = index % 6;
    return {
      x: restockSpot.x,
      z: z - 0.89 - bay * 1.164,
      product: products[bay][0],
      kind,
    };
  },
);

export function restockRoute(position, random = Math.random) {
  let index,
    goal,
    time,
    turn,
    speed,
    stuck,
    delay,
    bubbles,
    burst,
    direction,
    near;
  const state = {};
  function reset() {
    position.x = restockSpot.x;
    position.z = restockSpot.z;
    index = goal = 0;
    time = turn = speed = stuck = 0;
    delay = bubbles = burst = near = 0;
    direction = 1;
    Object.assign(state, {
      phase: "shelve",
      heading: facing,
      travel: 0,
      speed: 0,
      stop: restockStops[0],
      time: 0,
      breath: 0,
      near: false,
    });
  }
  reset();
  function update(dt, view, others, talking) {
    const dist = Math.hypot(view.x - position.x, view.z - position.z);
    const close =
      dist < 3.2 && clear([position.x, position.z], [view.x, view.z]);
    state.near = close;
    near = close ? near + dt : 0;
    delay = Math.max(0, delay - dt);
    if (!close || talking) {
      if (bubbles) delay = 24;
      bubbles = 0;
    } else if (!bubbles && near > 0.25 && !delay) {
      bubbles = random() < 0.5 ? 1 : 2;
      burst = 0;
    }
    state.breath = bubbles
      ? smooth(burst, 0, 0.81) * (1 - smooth(burst, 1.08, 1.21))
      : 0;
    if (bubbles && (burst += dt) >= 1.56) {
      burst = 0;
      bubbles--;
      if (!bubbles) delay = 24 + random() * 9;
    }
    time += dt;
    state.travel = 0;
    if (state.phase === "shelve" && time >= 3.55) {
      goal = (index + direction + restockStops.length) % restockStops.length;
      state.phase = "walk";
      time = 0;
    }
    if (state.phase === "walk") {
      const end = restockStops[goal];
      const dz = end.z - position.z,
        gap = Math.abs(dz),
        dir = Math.sign(dz);
      turn = damp(turn, dir * (Math.PI / 2) * smooth(gap, 0.04, 0.57), 9, dt);
      state.heading = facing + turn;
      speed = Math.min(1.02, speed + dt * 2.7, Math.sqrt(4 * gap));
      const step = Math.min(gap, speed * dt * smooth(time, 0.09, 0.43));
      // The carton's outer corner needs the same clearance as a shopper
      // basket. Yield in place, or head back if the next bay stays occupied.
      const blocked = (p, r) => {
        const x = p.x - position.x,
          z = (p.z - position.z) * dir;
        return z > 0 && x * x + Math.max(0, z - step) ** 2 < r * r;
      };
      if (
        !basketClear(position.x, position.z + dir * step) ||
        blocked(view, 0.92) ||
        others.some((p) => blocked(p, 1.07))
      ) {
        speed = 0;
        stuck += dt;
        if (stuck > 1.8) {
          [index, goal] = [goal, index];
          direction *= -1;
          time = stuck = 0;
        }
      } else {
        stuck = 0;
        position.z += step * dir;
        state.travel = step;
        if (gap <= step) {
          index = goal;
          state.stop = end;
          state.phase = "shelve";
          time = speed = 0;
        }
      }
    } else {
      turn = damp(turn, 0, 12, dt);
      state.heading = facing + turn;
    }
    state.speed = dt ? state.travel / dt : 0;
    state.time = state.phase === "shelve" ? time : 0;
    return state;
  }
  return { state, update, reset };
}
