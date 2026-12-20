import {silentBrowser} from "./silent-browser.mjs";
import {pathToFileURL} from "node:url";
import {writeFileSync,mkdirSync} from "node:fs";
const folder=process.env.REVIEW_DIR||"dist/aerial";
mkdirSync(folder,{recursive:true});
const browser=await silentBrowser({channel:"chrome",args:process.platform==="darwin"?["--use-angle=metal","--enable-gpu"]:["--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({viewport:{width:1440,height:960}});
  p.on("pageerror",e=>console.error(e.message.slice(0,200)));
  await p.goto(pathToFileURL("dist/test-market.html").href);
  await p.click("#start");await p.click("#start");await p.waitForSelector("#hud:visible");
  const frames=[
    ["plan",0,46,15.2,0,0,15.2,46],
    ["south",0,31,42,0,0,15,56],
    ["entry",16.4,6.8,31,16,0,25,66],
    ["breakfast",16.7,4.95,23,21.6,1,21.5,60],
    ["produce",20,9,16,12,0,10,64],
    ["meat",12,7,6,9,0,0,65],
    ["bakery",2,5.7,6,0,0,0,64],
    ["west",-12,6,6,-14,0,0,68],
    ["cold",-16,7,6,-18,0,13,65],
    ["aisleFlight",-9,15,13,0,0,17,68],
    ["exit",-3,9,24,-4,0,30,68],
    ["out",0,29,39,0,0,15,58],
  ];
  for(const [name,...args] of frames){
    await p.evaluate(args=>window.inspectMarket.drone(...args),args);
    await p.waitForTimeout(295);
    await p.screenshot({path:folder+"/"+name+".png"});
  }
  if(process.argv.includes("--film")){
    const film=await p.evaluate(async frames=>{
      const cam=(...a)=>window.inspectMarket.drone(...a);
      const points=frames.slice(1).map(row=>row.slice(1));
      cam(...points[0]);await new Promise(r=>setTimeout(r,200));
      const stream=document.querySelector("#shop").captureStream(30);
      const recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp8",videoBitsPerSecond:6400000});
      const chunks=[];
      recorder.ondataavailable=e=>chunks.push(e.data);
      const end=new Promise(r=>recorder.onstop=()=>r());
      recorder.start();
      for(let j=0;j<points.length-1;j++){
        const a=points[j],b=points[j+1];
        const start=performance.now();
        for(;;){
          await new Promise(requestAnimationFrame);
          const f=Math.min(1,(performance.now()-start)/1870);
          cam(...a.map((v,i)=>v+(b[i]-v)*f*f*(3-2*f)));
          if(f===1)break;
        }
      }
      recorder.stop();await end;
      const data=new FileReader();
      return await new Promise(r=>{data.onload=()=>r(data.result.split(",")[1]);data.readAsDataURL(new Blob(chunks))});
    },frames);
    writeFileSync(folder+"/Flyover.webm",Buffer.from(film,"base64"));
  }
}finally{await browser.close()}
