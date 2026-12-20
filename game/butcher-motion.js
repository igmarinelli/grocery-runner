import { MathUtils, Object3D } from "three";

// Times in milliseconds. Ease into each accent and give it a longer release.
const ease = MathUtils.smoothstep;
function accent(t, start, peak, end) {
  return ease(t, start, peak) * (1 - ease(t, peak, end));
}

export function butcherMotion(actor) {
  const reach = actor.getObjectByName("LeonReach");
  const rest = actor.getObjectByName("LeonRest");
  const left = reach.parent, right = rest.parent;
  const palm = group => group.children.find(child => child.name.startsWith("Palm"));
  const serving = palm(reach), free = palm(rest);
  // The exported hands are both palm down. Supinate the serving hand,
  // then give the wrapper its own upright coordinate frame at the wrist.
  const support = new Object3D();
  support.rotation.z = Math.PI;
  serving.add(support);
  let greeting = -Infinity, handoff = -Infinity, variation = 0, offer = 0;
  let previous, active = false, presented = -Infinity;

  function reset() {
    presented = greeting = handoff = -Infinity;
    previous = undefined;
    active = false;
    offer = 0;
  }

  function frame(now, ordering, reduced) {
    const dt = previous === undefined ? 0 : Math.max(0, now - previous);
    previous = now;
    if (ordering && !active) {
      handoff = -Infinity;
      presented = now;
    }
    active = ordering;
    offer = reduced ? Number(ordering) : MathUtils.damp(
      offer, Number(ordering), ordering ? 6 : 4, dt / 1000,
    );
    const wave = reduced ? 0 : Math.sin(now * .00215);
    const shift = reduced ? 0 : Math.sin(now * .00137 + .84);
    const restBeat = reduced ? 0 : accent(now % 6200, 1750, 2550, 3740);
    const t = now - greeting;
    const hello = reduced ? 0 : accent(t, 35, 510, 1550) +
      .48 * accent(t, 1380, 1770 + variation * 140, 2710);
    const follow = reduced ? 0 : accent(t, 320, 870, 2010);
    const pass = reduced ? 0 : accent(now - handoff, 0, 165, 710);
    // Let the question have a gesture even if the greeting has finished.
    // Avoid stacking two full lifts when the player orders immediately.
    const indicate = reduced ? 0 : offer * accent(now - presented, 170, 825, 1990);
    const lift = Math.max(hello, .79 * indicate);
    const idle = 1 - offer;
    // The elbows are skinned bones. Leave both sleeves anchored while the
    // hands move on different beats and the watch follows the free forearm.
    left.rotation.set(
      -.065 - .065 * wave - .103 * offer - .17 * follow * idle - .10 * pass,
      -.08 + .15 * shift * idle + .15 * offer + .115 * indicate + .08 * pass,
      -.045 * shift * idle,
    );
    right.rotation.set(
      -.10 + .049 * shift - .09 * restBeat * (1 - lift) - .36 * lift - .105 * offer - .04 * pass,
      .075 + .135 * wave + .22 * hello - .13 * offer - .135 * indicate,
      .06 * shift + .16 * lift,
    );
    // Level the paper parcel against the wrist, below the glass canopy.
    serving.rotation.set(
      -left.rotation.x * offer + idle * (.065 * shift - .055 * follow),
      .07 * wave * idle,
      Math.PI + (.095 * shift + .1 * follow) * idle,
    );
    free.rotation.set(
      .085 * wave - .14 * lift + .08 * offer,
      .115 * shift + .21 * hello - .25 * indicate,
      -.085 * wave - (.47 + variation * .08) * lift - .18 * offer,
    );
    actor.rotation.y = .022 * shift - .039 * hello + .025 * pass;
    actor.rotation.x = .005 * wave + .011 * follow + .012 * pass;
  }

  return {
    support, frame, reset,
    greet(now) {
      greeting = now;
      variation = 1 - variation;
    },
    pass(now) { handoff = now; },
  };
}
