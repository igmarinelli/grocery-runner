import * as T from "three";

// A short tabletop shot. Reuse the purchased meshes, including the butcher's
// paper wrap. Nothing in the kitchen can mutate a run after payment.
export function kitchen({renderer,world,mesh,group,box,cyl,shade,paint,metal,lumber,maps,panel,oval}) {
  const set=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.02,16);
  set.environment=world.environment;
  set.environmentIntensity=.27;
  set.background=new T.Color(0xe5ccab);
  const sun=new T.DirectionalLight(0xffedcd,2.38);
  sun.position.set(-2,3,1);
  set.add(sun,new T.HemisphereLight(0xfff4e3,0xffddb4,1.52));
  for(let i=0;i<14;i++) box(0,-.038,-1.02+i*.152,3,.076,.152,lumber[i%6],set,.002);
  const tile=new T.MeshStandardMaterial({color:0xe9e5d6,roughness:.21});
  box(0,.65,-1.06,5,2,.1,0x998874,set);
  for(let j=0;j<9;j++)for(let i=-6;i<=6;i++)
    box(i*.264+.132*(j%2),j*.135,-.987,.261,.132,.052,tile,set,.005);
  box(0,.585,-.86,3,.04,.22,lumber[3],set,.005);
  for (const x of [-.69,.67,.95]){
    const g=group(x,.001,-.73,set);
    cyl(0,.121,0,.088,.24,0xf2e5c7,g,.094);
    cyl(0,.253,0,.095,.026,lumber[1],g);
    cyl(0,.273,0,.023,.02,metal,g);
    shade(0,.001,0,.33,.31,g);
  }
  for(const x of [-.96,1]) {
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
    const g=group(-.437,.001,0,set);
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
    shade(.018,.001,0,.624,.54,g);
    g.rotation.y=.18;
    return g;
  });
  const hud=document.createElement("div");
  hud.id="unpack";
  hud.hidden=true;
  hud.innerHTML="<div>Back home</div><span></span><button>Skip ›</button>";
  document.body.append(hud);
  const label=hud.querySelector("span");
  hud.querySelector("button").onclick=skip;
  const pool=Array.from({length:16},()=>({
    pivot:group(0,0,0,set),shadow:shade(0,.002,0,.32,.28,set)
  }));
  let startTime, elapsed, duration, objects=[], done, audio, quiet;
  function start(contents,reveal,reuse,fx,onDone) {
    quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
    bags.forEach((g,i)=>g.visible=Number(reuse)===i);
    for(const {pivot,shadow} of pool){
      pivot.clear();
      shadow.visible=false;
    }
    const items=[...contents.filter(p=>p!==reveal).sort((a,b)=>a.kind==="fruit"?1:b.kind==="fruit"?-1:0),reveal];
    const cols=Math.min(4,Math.ceil(Math.sqrt(items.length)));
    const rows=Math.ceil(items.length/cols);
    const interval=Math.min(.245,1.77/Math.max(1,items.length-1));
    objects=items.map((p,i)=>{
      const {pivot,shadow}=pool[i];
      const model=p.model.clone();
      pivot.add(model);
      model.position.set(0,0,0);
      model.scale.setScalar(1);
      model.rotation.set(0,0,0);
      const bounds=new T.Box3().setFromObject(model,true);
      const dims=bounds.getSize(new T.Vector3());
      const scale=Math.min(1,.198/dims.x,.168/dims.z,.292/dims.y);
      model.scale.setScalar(scale);
      model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
      const row=Math.floor(i/cols);
      const col=i%cols;
      const x=.184+(col-(Math.min(cols,items.length-row*cols)-1)*.5)*.227;
      const z=(row-(rows-1)*.5)*.207;
      shadow.position.set(x,.002,z);
      const width=Math.max(.083,dims.x*scale);
      shadow.scale.set(width*1.86/.32,Math.max(.14,dims.z*scale*1.8)/.28,1);
      return {pivot,shadow,x,z,y:dims.y*scale/2+.002,at:i*interval,name:p.name,landed:false};
    });
    duration=quiet?.86:objects.at(-1).at+1.29;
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
    finish();
  }
  function frame(now){
    // A slow first frame (shader compilation or tab resume) should never
    // skip the entire unpacking shot. Payment already stopped the race.
    elapsed+=Math.max(0,Math.min(.125,(now-startTime)*.001));
    startTime=now;
    const t=elapsed;
    if(t>=duration) return skip();
    camera.aspect=innerWidth/innerHeight;
    const zoom=Math.max(1,1.48/camera.aspect)*(quiet?1:1.065-.085*t/duration);
    camera.position.set(.085, .16+1.09*zoom,1.38*zoom);
    camera.lookAt(0,.192,0);
    camera.updateProjectionMatrix();
    for(const [i,o] of objects.entries()){
      const a=quiet?1:T.MathUtils.clamp((t-o.at)/.55,0,1);
      const b=T.MathUtils.smoothstep(a,.23,1);
      const rise=T.MathUtils.smoothstep(a,0,.37);
      const land=T.MathUtils.smoothstep(a,.51,1);
      o.pivot.visible=a>0;
      o.pivot.position.set(-.437+(o.x+.437)*b,.119+.361*rise-(.480-o.y)*land,o.z*b);
      o.pivot.rotation.set(.16*Math.sin(a*Math.PI),.14*Math.sin(i*3.7)-.45*(1-b),-.29*Math.sin(a*Math.PI*2));
      o.shadow.visible=a>.925;
      if(a===1&&!o.landed){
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
