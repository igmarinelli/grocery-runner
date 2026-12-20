import * as T from "three";

// Rotate at the base of the skull. The chin follows the head, the throat
// shares that motion and the seam at the collar is fixed to the torso.
export function neck(surface, accessories, pivot, collar, jaw) {
  const parent = surface.parent;
  const root = new T.Bone(), head = new T.Bone();
  parent.add(root);
  root.add(head);
  head.position.copy(pivot);
  parent.updateWorldMatrix(true, true);
  head.attach(accessories);
  const g = surface.geometry, p = g.attributes.position;
  const weights=[], joints=[];
  for(let i=0;i<p.count;i++){
    const amount=collar===undefined?g.attributes.uv.getX(i):T.MathUtils.smoothstep(p.getY(i),collar,jaw);
    joints.push(0,1,0,0);
    weights.push(1-amount,amount,0,0);
  }
  g.setAttribute("skinIndex",new T.Uint16BufferAttribute(joints,4));
  g.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
  const body=new T.SkinnedMesh(g,surface.material);
  body.name=surface.name;
  surface.removeFromParent();
  parent.add(body);
  parent.updateWorldMatrix(true,true);
  body.bind(new T.Skeleton([root,head]));
  head.userData.surface=body;
  return head;
}
