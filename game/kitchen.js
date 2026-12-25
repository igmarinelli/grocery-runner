import { bagPosition, unpackLayout, unpackLens, unpackPose } from "./unpack-layout.js";
import { makeWife } from "./wife.js";
import * as T from "three";

// A short tabletop shot. Reuse the purchased meshes, including the butcher's
// paper wrap. Nothing in the kitchen can mutate a run after payment.
export async function kitchen({renderer,world,mesh,group,box,cyl,shade,paint,metal,lumber,maps,panel,oval}) {
  const set=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.02,16);
  const wife=await makeWife(set);
  set.environment=world.environment;
  set.environmentIntensity=.27;
  set.background=new T.Color(0xe5ccab);
  const sun=new T.DirectionalLight(0xffedcd,2.38);
  sun.position.set(-2,3,1);
  const fill = new T.HemisphereLight(0xfff4e3,0xffddb4,1.52);
  set.add(sun,fill);
  for(let i=0;i<14;i++) box(0,-.038,-1.02+i*.152,3,.076,.152,lumber[i%6],set,.002);
  const tile=new T.MeshStandardMaterial({color:0xe9e5d6,roughness:.21});
  box(0,.65,-1.562,5,2,.1,0x998874,set);
  for(let j=-1;j<11;j++)for(let i=-9;i<=9;i++)
    box(i*.264+.132*(j%2),j*.135,-1.486,.261,.132,.052,tile,set,.005);
  box(0,.585,-1.35,3.8,.04,.22,lumber[3],set,.005);
  for(const [x,name] of [[-.84,"COFFEE"],[-.698,"TEA"],[.603,"CUMIN"],[.753,"PEPPER"],[.902,"PAPRIKA"]]) {
    const jar=group(x,.605,-1.346,set);
    const h=.139+.039*Math.cos(x*24);
    cyl(0,h/2,0,.063,h,x<0?0x487763:0xd9ab75,jar);
    cyl(0,h+.009,0,.067,.018,metal,jar);
    const mark=paint(160,84,(c,w,h)=>{
      c.fillStyle="#f5ecd9";c.fillRect(0,0,w,h);
      c.fillStyle="#284539";c.textAlign="center";c.font="bold 29px Georgia";c.fillText(name,w/2,53,145);
    });
    mesh(new T.CylinderGeometry(.064,.064,.043,18,1,true,-.66,1.32),new T.MeshStandardMaterial({map:mark}),0,h*.54,0,jar);
    shade(0,.002,0,.18,.18,jar);
  }
  const herbs=group(-.473,.605,-1.34,set);
  cyl(0,.066,0,.089,.129,0xb96944,herbs,.066);
  cyl(0,.124,0,.093,.027,0xcd7955,herbs);
  cyl(0,.138,0,.081,.006,0x523528,herbs);
  shade(0,.002,0,.24,.21,herbs);
  for(let i=0;i<17;i++){
    const sprig=group(0,.132,0,herbs);
    sprig.rotation.y=i*2.39;
    sprig.rotation.z=.24+.075*i;
    const h=.115+Math.sin(i*12)*.037;
    cyl(0,h/2,0,.002,h,0x42633c,sprig);
    for(const s of [-1,1]) {
      const leaf=oval(s*.018,h,0,.021,.051,.011,[0x658442,0x336643,0x5d843b][i%3],sprig);
      leaf.rotation.z=-s*.69;
    }
  }
  for(const [i,x] of [.434,.765].entries()){
    const board=group(x,.338,-1.416,set);
    board.rotation.z=i?.09:-.11;
    box(0,-.071,0,.215,.274,.038,lumber[2+i],board,.017);
    box(0,.114,0,.056,.112,.033,lumber[2+i],board,.013);
    cyl(0,.145,.022,.01,.036,metal,board).rotation.x=Math.PI/2;
  }
  for (const x of [-.69,.67,.95]){
    const g=group(x,.001,-.73,set);
    cyl(0,.121,0,.088,.24,0xf2e5c7,g,.094);
    cyl(0,.253,0,.095,.026,lumber[1],g);
    cyl(0,.273,0,.023,.02,metal,g);
    shade(0,.001,0,.33,.31,g);
  }
  for(const x of [-1.17,1.235]) {
    const g=group(x,0,-.48,set);
    cyl(0,.085,0,.126,.17,0x965139,g,.099);
    cyl(0,.17,0,.135,.036,0xb16a47,g);
    for(let i=0;i<23;i++){
      const branch=group(0,.16,0,g);
      branch.rotation.y=i*2.39;
      branch.rotation.z=.32+.054*i;
      cyl(0,.114,0,.002,.22,0x294321,branch);
      oval(0,.206,0,.039,.127,.013,[0x46662e,0x274123,0x568740][i%3],branch);
    }
    shade(0,.002,0,.45,.39,g);
  }
  const bags=[false,true].map(reuse=>{
    const g=group(bagPosition.x,.001,bagPosition.z,set);
    const fabric=new T.MeshStandardMaterial({map:maps.cotton,color:reuse?0x275941:0xd9a977,roughness:.93});
    const trim=reuse?0xeedcba:0xa0764a;
    const h=.31;
    for(const dir of [-1,1]){
      box(0,h/2,dir*.137,.34,h,.008,fabric,g,.003);
      box(dir*.166,h/2,0,.009,h,.274,fabric,g,.002);
      box(0,h-.008,dir*.142,.338,.013,.003,trim,g);
      const path=new T.CatmullRomCurve3([[-.074,h-.03],[-.066,h+.059],[0,h+.094],[.066,h+.059],[.074,h-.03]].map(([x,y])=>new T.Vector3(x,y,dir*(.143+.036*Math.sin((y-h)*15)))));
      mesh(new T.TubeGeometry(path,30,reuse?.009:.005,8),trim,0,0,0,g);
    }
    box(0,.006,0,.332,.009,.268,reuse?0x0d251b:0x5b4129,g);
    panel(0,.166,.144,.246,.104,"#174231",[["HOLY FOODS",.41,.225,"bold"],["FRESH MARKET",.72,.111,"800","#ffdd94"]],g);
    shade(0,.001,0,.456,.372,g);
    g.rotation.y=.18;
    return g;
  });
  const hud=document.createElement("div");
  hud.id="unpack";
  hud.hidden=true;
  hud.innerHTML='<div>Back home</div><span></span><button data-shortcut="1" aria-keyshortcuts="1">Skip ›</button>';
  document.body.append(hud);
  const label=hud.querySelector("span");
  label.setAttribute("role","status");
  Object.assign(label.style,{maxWidth:"min(86vw,670px)",width:"max-content",
    whiteSpace:"normal",textAlign:"center",lineHeight:"1.35",textWrap:"balance"});
  hud.querySelector("button").onclick=skip;
  const pool=Array.from({length:16},()=>({
    pivot:group(0,0,0,set),shadow:shade(0,.002,0,.32,.28,set)
  }));
  let startTime, elapsed, duration, objects=[], done, audio, quiet;
  let reaction, spoken, cut, onVerdict, layout;
  function start(contents,reveal,reuse,fx,onDone,line,verdict) {
    sun.intensity=2.38;
    fill.intensity=1.52;
    reaction=line;
    onVerdict=verdict;
    spoken=false;
    cut=0;
    wife.show(false);
    hud.dataset.shot="unload";
    label.hidden=false;
    quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
    bags.forEach((g,i)=>g.visible=Number(reuse)===i);
    for(const {pivot,shadow} of pool){
      pivot.clear();
      shadow.visible=false;
    }
    const items=[...contents.filter(p=>p!==reveal).sort((a,b)=>a.kind==="fruit"?1:b.kind==="fruit"?-1:0),reveal];
    // Measure visible parts of the cloned products in their own frame.
    // The butcher's raw cut is hidden inside a new paper parcel, and the
    // pooled pivots may still have the transforms from the previous run.
    objects=items.map((p,i)=>{
      const model=p.model.clone();
      const hidden=[];
      model.traverse(o=>{if(!o.visible)hidden.push(o)});
      for(const o of hidden)o.removeFromParent();
      model.position.set(0,0,0);
      model.scale.setScalar(1);
      model.rotation.set(0,0,0);
      const bounds=new T.Box3().setFromObject(model,true);
      return {...pool[i],model,bounds,name:p.name,landed:false};
    });
    layout=unpackLayout(objects.map(o=>o.bounds.getSize(new T.Vector3())));
    for(const [i,{pivot,shadow,model,bounds}] of objects.entries()){
      const slot=layout.objects[i];
      model.scale.setScalar(slot.scale);
      model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-slot.scale);
      pivot.add(model);
      shadow.position.set(slot.x,.001,slot.z);
    }
    duration=quiet?.86:layout.duration;
    done=onDone;
    startTime=performance.now();
    elapsed=0;
    hud.hidden=false;
    label.textContent="Unpacking…";
    audio=fx;
    audio?.touch();
    frame(startTime);
  }
  function skip(){
    if(!done)return;
    const finish=done;
    done=null;
    hud.hidden=true;
    wife.show(false);
    if(spoken) audio?.stopSpeech?.();
    finish();
  }
  function frame(now){
    // A slow first frame (shader compilation or tab resume) should never
    // skip the entire unpacking shot. Payment already stopped the race.
    elapsed+=Math.max(0,Math.min(.125,(now-startTime)*.001));
    startTime=now;
    const t=elapsed;
    camera.aspect=innerWidth/innerHeight;
    if(t>=duration) {
      if(!reaction)return skip();
      if(hud.dataset.shot!=="reaction") {
        sun.intensity=1.85;
        fill.intensity=1.2;
        cut=now;
        hud.dataset.shot="reaction";
        wife.show(true);
        label.hidden=true;
      }
      const beat=(now-cut)*.001-(quiet?0:.32);
      if(beat>=0&&!spoken){
        spoken=true;
        onVerdict?.();
        label.textContent=reaction.text;
        label.hidden=false;
        audio?.speak(reaction.voice,reaction.text,1);
      }
      if(beat>reaction.duration+.48)return skip();
      // Frame the conversation above the far edge of the countertop.
      const distance=Math.max(1,.83/camera.aspect);
      const push=quiet?0:.116*T.MathUtils.smoothstep(beat,-.3,reaction.duration);
      camera.position.set(.048,.703,-.948+distance*(1.68-push));
      camera.lookAt(0,.626,-.948);
      camera.updateProjectionMatrix();
      wife.frame(now,audio?.speechTime ?? beat,reaction,quiet);
      renderer.clear();
      renderer.render(set,camera);
      return;
    }
    const lens=unpackLens(layout,camera.aspect,quiet?1:t/duration);
    camera.position.set(lens.x,lens.y,lens.z);
    camera.lookAt(lens.x,lens.targetY,lens.targetZ);
    camera.updateProjectionMatrix();
    for(const [i,o] of objects.entries()){
      const slot=layout.objects[i];
      const pose=unpackPose(slot,quiet?layout.duration:t,lens);
      o.pivot.visible=pose.visible;
      o.pivot.position.set(pose.x,pose.y,pose.z);
      o.pivot.rotation.set(0,pose.yaw,0);
      o.shadow.visible=pose.shadow>0;
      o.shadow.scale.set(slot.shadeWidth*pose.shadow/.32,slot.shadeDepth*pose.shadow/.28,1);
      if(pose.landed&&!o.landed){
        o.landed=true;
        label.textContent=(i+1)+" / "+objects.length+"   ·   "+o.name;
        if(!quiet||i===objects.length-1) audio?.drop(0);
      }
    }
    renderer.clear();
    renderer.render(set,camera);
  }
  return {start,frame,skip};
}
