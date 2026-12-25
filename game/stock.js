import { behindAisle } from "./stock-visibility.js";
import * as T from "three";

// Every piece of stock owns a transform, renderable model and a stable identity.
// Instance the shelf population in batches. Lift a unit by vacating only that
// instance, then reparent the original mesh to the hand, basket and back.
export function makeStock(world, renderer) {
  const units = [],
    batches = new Map(),
    block = [],
    zero = new T.Matrix4().makeScale(0, 0, 0);
  const caster = new T.Raycaster(),
    point = new T.Vector2(),
    hits = [];
  const outline = new T.Group();
  const edge = new T.MeshBasicMaterial({ color: 0xc9ff31, side: T.BackSide });
  const wash = new T.MeshBasicMaterial({
    color: 0xf2ff8f,
    transparent: true,
    opacity: 0.155,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  // Only actual triangles from one SKU instance enter the highlight pass.
  // Never draw the broad-phase bounds, a fixture or the instanced batches.
  outline.matrixAutoUpdate=false;
  const groups=new Map();
  function bucket(point) {
    const key=Math.floor(point.x/3)+":"+Math.floor(point.z/3);
    if(!groups.has(key))groups.set(key,{bounds:new T.Box3(),units:[],blocks:[]});
    return groups.get(key);
  }
  const inRange=({bounds})=>bounds.distanceToPoint(caster.ray.origin)<=caster.far && caster.ray.intersectsBox(bounds);

  // Keep the two faces of a rack separate so a hidden side doesn't
  // submit hundreds of packages when only the other side is visible.
  const faces = new Map(), panels = [];
  function aislePanel(mesh) {
    block.push(mesh);
    mesh.updateWorldMatrix(true, false);
    panels.push(new T.Box3().setFromObject(mesh).expandByScalar(-0.02));
  }
  const frustum = new T.Frustum(), clip = new T.Matrix4();
  function prepareView(camera) {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const {bounds, group} of faces.values()) {
      // Render all shadow casters whenever the cached shadow map changes.
      group.visible = renderer.shadowMap.needsUpdate ||
        (frustum.intersectsBox(bounds) && !behindAisle(camera.position, bounds, panels));
    }
  }

  let current = null;
  function add(p, m, side = 0, shadow = null) {
    m.updateWorldMatrix(true, true);
    const home = new T.Vector3(),
      spin = new T.Quaternion(),
      size = new T.Vector3();
    m.matrixWorld.decompose(home, spin, size);
    const unit = {
      ...p,
      side,
      id: units.length,
      model: m,
      home,
      spin,
      size,
      parts: [],
      away: false,
      bounds: new T.Box3().setFromObject(m),
    };
    units.push(unit);
    const cell=bucket(home);
    cell.bounds.union(unit.bounds);
    cell.units.push(unit);
    // Original bakery meshes stay in the scene so their contact shadows follow them.
    if (p.kind === "bread") return;
    if (shadow) {
      const key = "contact";
      if (!batches.has(key))
        batches.set(key, {
          geometry: shadow.geometry,
          material: shadow.material,
          poses: [],
        });
      const batch = batches.get(key);
      unit.parts.push({
        batch,
        index: batch.poses.push(shadow.matrixWorld.clone()) - 1,
      });
    }
    const face = side ? p.station + ":" + side : "";
    if (face && !faces.has(face)) {
      const group = new T.Group();
      world.add(group);
      faces.set(face, { group, bounds: new T.Box3() });
    }
    if (face) faces.get(face).bounds.union(unit.bounds);
    m.traverse((child) => {
      if (!child.isMesh) return;
      const key =
        face + "|" + child.material.uuid +
        "|" +
        child.geometry.type +
        "|" +
        JSON.stringify(child.geometry.parameters ?? child.geometry.uuid);
      let batch = batches.get(key);
      if (!batch) {
        batch = {
          face,
          geometry: child.geometry,
          material: child.material,
          poses: [],
        };
        batches.set(key, batch);
      }
      unit.parts.push({
        batch,
        index: batch.poses.push(child.matrixWorld.clone()) - 1,
      });
    });
    m.removeFromParent();
    m.position.copy(home);
    m.quaternion.copy(spin);
    m.scale.copy(size);
    m.updateMatrixWorld(true);
  }
  function build() {
    for (const batch of batches.values()) {
      const m = (batch.instances = new T.InstancedMesh(
        batch.geometry,
        batch.material,
        batch.poses.length,
      ));
      batch.poses.forEach((pose, i) => m.setMatrixAt(i, pose));
      m.castShadow = !m.material.transparent;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      (batch.face ? faces.get(batch.face).group : world).add(m);
    }
    for (const m of block) {
      m.updateWorldMatrix(true,false);
      const bounds=new T.Box3().setFromObject(m),cell=bucket(bounds.getCenter(new T.Vector3()));
      cell.bounds.union(bounds);
      cell.blocks.push(m);
    }
  }
  function occupied(unit, on) {
    for (const { batch, index } of unit.parts) {
      batch.instances.setMatrixAt(index, on ? batch.poses[index] : zero);
      batch.instances.instanceMatrix.needsUpdate = true;
    }
    unit.away = !on;
    renderer.shadowMap.needsUpdate = true;
  }
  function lift(p) {
    if (p.away) return;
    highlight(null);
    occupied(p, false);
    if (p.model.parent !== world) world.add(p.model);
  }
  function restore(p) {
    const m = p.model;
    if (p.package) {
      p.package.removeFromParent();
      m.children[0].visible = true;
      p.package = null;
    }
    if (p.kind !== "bread") m.removeFromParent();
    else if (m.parent !== world) world.add(m);
    m.position.copy(p.home);
    m.quaternion.copy(p.spin);
    m.scale.copy(p.size);
    m.updateMatrixWorld(true);
    occupied(p, true);
  }
  function reset() {
    highlight(null);
    for (const u of units) if (u.away) restore(u);
  }
  function hit(camera) {
    caster.setFromCamera(point, camera);
    caster.far = 2.76;
    let item = null;
    for(const cell of groups.values()) if(inRange(cell)) for (const u of cell.units) {
      if (u.away || !caster.ray.intersectsBox(u.bounds)) continue;
      hits.length = 0;
      caster.intersectObject(u.model, true, hits);
      if (hits.length && hits[0].distance < caster.far) {
        caster.far = hits[0].distance;
        item = u;
      }
    }
    if (!item) return null;
    hits.length = 0;
    for(const cell of groups.values()) if(inRange(cell))caster.intersectObjects(cell.blocks,false,hits);
    return hits.length ? null : item;
  }
  function highlight(p, parent=world) {
    if(current!==p||outline.parent!==parent){
      current=p;
      outline.removeFromParent();
      outline.clear();
      if(!p)return;
      const model=p.model;
      model.updateWorldMatrix(true,true);
      const inverse=model.matrixWorld.clone().invert();
      model.traverseVisible(o=>{
        if(!o.isMesh||o.isInstancedMesh||o.isLine||o.material.visible===false)return;
        // An opaque back-face outline turns clear wrappers into solid neon
        // panels. Tint the film and outline the contents and seams instead.
        for(const material of o.material.transparent ? [wash] : [edge,wash]){
          const accent=new T.Mesh(o.geometry,material);
          accent.matrixAutoUpdate=false;
          accent.matrix.multiplyMatrices(inverse,o.matrixWorld);
          if(material===edge)accent.matrix.premultiply(new T.Matrix4().makeScale(1.04,1.04,1.04));
          outline.add(accent);
        }
      });
      parent.add(outline);
    }
    if(!p)return;
    // Keep the entire transform including scale, even while the basket moves.
    p.model.updateMatrix();
    outline.matrix.copy(p.model.matrix);
    outline.matrixWorldNeedsUpdate=true;
  }
  function selected() {return current?.id;}
  return { aislePanel, prepareView, selected, units, add, build, lift, restore, reset, hit, highlight, block };
}
