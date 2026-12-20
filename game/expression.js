import { shadeNape } from "./neck.js";
import { butcherShape, butcherMouth } from "./butcher-speech.js";
import * as T from "three";

// Landmarks in the local coordinates of each sculpt (metres). Keep the
// expression offsets on the skinned mesh so they travel with head turns.
const faces={
  Wife:[.668,.047,.024,.578,.052,.505],
  Runner:[.5815,.043,.021,.491,.049,.432],
  Leon:[1.718,.051,.028,1.617,.072,1.49],
  Joy:[1.629,.052,.029,1.533,.061,1.462],
  Frank:[.696,.044,.026,.594,.056,.5],
  Sofia:[.681,.049,.028,.575,.051,.5],
  Sunny:[.681,.049,.028,.575,.051,.5],
  Max:[.699,.046,.026,.595,.055,.5],
};
const smooth=T.MathUtils.smoothstep;
let talking;
export function speechMotion(index,text,clipId,clock){
  const cue={clipId,clock,name:index===46?"Sunny":index>=12&&index<=35?"Wife":["Frank","Sofia","Max"][Math.floor(index/2)]??(index===6?"Leon":"Joy"),
    start:performance.now(),length:Math.max(1200,text.length*66),laugh:index<12 && Math.random()<.24};
  talking=cue;
  return {
    start(){if(talking===cue){cue.start=performance.now();cue.playing=true;}},
    end(){if(talking===cue){cue.length=performance.now()-cue.start;cue.playing=false;cue.clock=null;}},
    stop(){if(talking===cue)talking=null;}
  };
}
export function expressions(bone,name) {
  const mesh=bone.userData.surface;
  const g=mesh.geometry, pos=g.attributes.position;
  const [eye,spacing,radius,mouth,width,chin]=faces[name];
  const grin=name==="Leon";
  const blink=[],jaw=[],smile=[],scowl=name==="Sunny"?[]:null;
  const base=new T.Vector3(), eyeY=eye;
  for(let i=0;i<pos.count;i++){
    const {x,y,z}=base.fromBufferAttribute(pos,i);
    const front=smooth(z,.045,.086);
    const dx=Math.abs(x)-spacing;
    const dy=y-eyeY;
    const zone=front*(1-smooth(Math.abs(dx),radius*.89,radius*1.52))*(1-smooth(Math.abs(dy),.016,.031));
    blink.push(0,(-.004-dy)*.974*zone,.0012*zone);
    const u=x/width, mid=mouth+.011*u*u;
    const chinWeight=front*(1-smooth(Math.abs(u),.52,1.58))*smooth(y,chin-.038,chin+.004);
    jaw.push(0,-(grin?.014:.013)*chinWeight*(1-smooth(y-mid,-.007,.004)),.001*chinWeight);
    const lift=front*(1-smooth(Math.abs(y-mouth),.011,.052))*Math.exp(-(((Math.abs(u)-.87)/.46)**2));
    smile.push(.005*Math.sign(x)*lift,.007*lift,.002*lift);
    if(scowl){
      const brow=front*(1-smooth(Math.abs(dx),.026,.048))*(1-smooth(Math.abs(dy-.044),.012,.029));
      const inner=1-smooth(dx,-.023,.024);
      const corner=front*smooth(Math.abs(u),.05,1.3)*(1-smooth(Math.abs(y-mouth),.014,.06));
      scowl.push(-.003*Math.sign(x)*inner*brow, (.004-.019*inner)*brow-.019*corner, .002*brow);
    }
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[blink,jaw,smile].map(a=>new T.Float32BufferAttribute(a,3));
  if(scowl)g.morphAttributes.position.push(new T.Float32BufferAttribute(scowl,3));
  mesh.updateMorphTargets();
  const gap={value:0};
  const m=mesh.material=mesh.material.clone();
  m.customProgramCacheKey=()=>"expression-"+name+"-nape";
  const lips=grin?butcherMouth(m):null;
  if(!grin){
    // Shade the inside of the parted lips in bind space. Their outline
    // follows the same smile curve as the jaw, even when looking sideways.
    m.onBeforeCompile=(s)=>{
      s.uniforms.opening=gap;
      s.vertexShader="varying vec3 restPoint;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nrestPoint=position;");
      s.fragmentShader="varying vec3 restPoint;uniform float opening;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        float ux=restPoint.x / ${width.toFixed(5)};
        float ly=restPoint.y-${mouth.toFixed(6)}-.011*ux*ux;
        float hole=opening*.0046*max(0.,1.-ux*ux);
        float mask=step(.06,restPoint.z)*smoothstep(.0,.0007,hole-abs(ly+.001));
        vec3 inside=mix(vec3(.045,.009,.006),vec3(.69,.61,.52),smoothstep(.00045,.0013,ly));
        diffuseColor.rgb=mix(diffuseColor.rgb,inside,mask);
      `);
    };
  }
  if(name!=="Wife")shadeNape(mesh,name);
  let next=performance.now()+1200+Math.random()*3300;
  let previous=0;
  return function pose(now,pleased=0,silentOpening=0,warning=0){
    const cue=talking?.name===name?talking:null;
    let elapsed=cue?now-cue.start:0;
    const duration=cue?.playing?Math.max(cue.length,Math.min(elapsed+150,6000)):cue?.length;
    const age=elapsed-duration;
    const laugh=cue?.laugh&&age>0&&age<720?Math.sin(age*.00436)*(.52+.48*Math.sin(age*.023)):0;
    const syllable=cue&&age<0?(.51+.31*Math.sin(elapsed*.031)+.18*Math.cos(elapsed*.046))*smooth(elapsed,0,85)*smooth(-age,0,125):0;
    const closure=smooth(now-next,0,74)*(1-smooth(now-next,93,207));
    if(now>next+210)next=now+2150+Math.random()*3550;
    if(__AUDIT__&&window.expressionTest) {
      const [lid,lip,cheek]=window.expressionTest;
      mesh.morphTargetInfluences.splice(0,3,lid,lip,cheek);
      gap.value=lip;return cheek;
    }
    const shape=grin&&cue?.playing?butcherShape(cue.clipId,cue.clock?.()):null;
    const voice=grin&&!cue?.playing?0:syllable;
    if(lips)lips(shape,voice);
    const opening=Math.max(shape?.[0]??voice,laugh,cue ? 0 : silentOpening);
    previous+=.52*(opening-previous);
    if(grin&&opening===0&&previous<.001)previous=0;
    gap.value=previous;
    mesh.morphTargetInfluences[0]=Math.max(closure,laugh*.46);
    mesh.morphTargetInfluences[1]=previous;
    mesh.morphTargetInfluences[2]=Math.max(pleased,laugh,previous*.37);
    if(scowl)mesh.morphTargetInfluences[3]=warning;
    return laugh;
  };
}
