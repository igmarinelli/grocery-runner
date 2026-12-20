import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Object3D, Vector3 } from "three";
import { butcherMotion } from "./butcher-motion.js";

// Use the exported joint offsets without needing an image decoder for the GLB.
function rig() {
  const file = readFileSync(new URL("./assets/Staff.glb", import.meta.url));
  const { nodes } = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
  const actor = new Object3D();
  const palms = [];
  for (const name of ["LeonReach", "LeonRest"]) {
    const data = nodes.find(n => n.name === name);
    const hand = data.children.map(i => nodes[i]).find(n => n.name.startsWith("Palm"));
    const joint = new Object3D(), arm = new Object3D(), palm = new Object3D();
    joint.position.fromArray(data.translation);
    arm.name = name;
    palm.name = hand.name;
    palm.position.fromArray(hand.translation);
    actor.add(joint);
    joint.add(arm);
    arm.add(palm);
    palms.push(palm);
  }
  return { motion: butcherMotion(actor), palms, actor };
}

test("the free hand greets independently and the parcel stays below the glass", () => {
  const { motion, palms, actor } = rig();
  const tips = [[], []];
  const parcel = new Object3D();
  parcel.position.set(0, .074, .071);
  parcel.rotation.y = .18;
  motion.support.add(parcel);
  for (let ms = 0; ms <= 13000; ms += 20) {
    if (ms % 3000 === 0) motion.greet(ms);
    const order = ms % 3000 >= 340 && ms % 3000 < 2240;
    if (ms % 3000 === 2240) motion.pass(ms);
    motion.frame(ms, order, false);
    actor.updateMatrixWorld(true);
    for (const [i, palm] of palms.entries()) {
      const finger = palm.localToWorld(new Vector3(0, -.021, .16));
      tips[i].push(finger);
      if (i === 0) assert(finger.y > palm.localToWorld(new Vector3(0, .021, .16)).y);
      assert(finger.y < 1.36 && finger.y > 1.01, "clear of the glass and steak trays");
    }
    if (order) for (const x of [-.128, .128]) for (const z of [-.097, .097]) {
      const corner = parcel.localToWorld(new Vector3(x, .05, z));
      assert(corner.y < 1.38, "leave room for the actor’s breathing below the glass");
    }
  }
  // The supporting hand moves mostly sideways to keep the parcel level.
  for (const samples of tips) {
    assert(samples.some(tip => tip.distanceTo(samples[0]) > .06));
  }
});

test("reduced motion keeps wrists steady during greetings and resets", () => {
  const { motion, palms } = rig();
  function pose(t) {
    motion.frame(t, false, true);
    return palms.map(p => p.localToWorld(new Vector3(0, 0, .15)).toArray());
  }
  const initial = pose(0);
  motion.greet(1);
  assert.deepEqual(pose(510), initial);
  motion.pass(710);
  assert.deepEqual(pose(900), initial);
  motion.reset();
  assert.deepEqual(pose(1000), initial);
});
