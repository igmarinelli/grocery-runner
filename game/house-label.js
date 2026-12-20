// Each range gets its own photographic subjects, type treatment and net weight.
// The order here is the stable department ID, independent of physical placement.
const ranges=[
 ["Daybreak","WHOLE GRAINS","12 OZ","302651"],
 ["Prairie Mills","BAKING ESSENTIALS","16 OZ","9a3721"],
 ["Stillwater","TEA COLLECTION","20 BAGS","17564c"],
 ["Trail Stop","ORIGINAL","6 OZ","972c35"],
 ["Bellavista","ITALIAN PANTRY","16 OZ","1c3362"],
 ["Field & Farm","HARVEST","15 OZ","1c503b"],
 ["Drift","SPARKLING WATER","12 FL OZ","17546b"],
 null,
 ["Port of Call","WORLD KITCHEN","12 OZ","833a2e"],
 ["Sunday","BAKED TREATS","8 OZ","70382a"],
 ["Sunnyvale","IN FRUIT JUICE","15 OZ","962e3d"],
];
export function houseLabel(c,p,w,h,sheets){
 const n=p.station-16;
 const [brand,series,weight,ink]=ranges[n];
 const index=n>6?n-6:n-5;
 const photo=sheets[Number(n>=5)];
 const row=n<5?n:index;
 const sw=photo.width/6,sh=photo.height/5;
 const [x,y]=[p.i*sw+sw*.045,row*sh+sh*.065];
 const white="#fff9eb",dark="#"+ink,base="#"+p.color;
 const band=(y,height,color)=>{c.fillStyle=color;c.fillRect(0,y*h,w,height*h)};
 const line=(t,at,size,color,font='bold DM')=>{
  c.font=font.replace(' ', ' '+Math.round(size*h)+'px ');
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  c.fillText(t,w/2,h*at,w*.92);
 };
 function image(top,bottom){
  c.drawImage(photo,x,y,sw*.91,sh*.87,0,top*h,w,(bottom-top)*h);
 }
 const name=p.name.toUpperCase();
 const sub=n===2&&p.i>=4?"ROASTED COFFEE   ·   12 OZ":series+"   ·   "+weight;
 band(0,1,dark);
 if(n===6){
  const accents=['#d2df62','#e690b7','#ffe485','#f4ac88','#90d9ed','#ffa7a0'];
  band(0,1,accents[p.i]);line(brand,.147,.179,dark,'italic Georgia');
  line("SPARKLING WATER",.294,.048,dark);
  c.save();c.beginPath();c.arc(w/2,h*.536,w*.39,0,Math.PI*2);c.clip();image(.337,.739);c.restore();
  line(name,.816,.097,dark,"800 Race");line("12 FL OZ",.918,.05,dark);
 }else if(n===2||n===4||n===9){
  band(.019,.96,white);
  image(.395,.891);
  line(brand,.113,.119,dark,"italic Georgia");
  line(name,.284,.14,dark,"800 Race");
  band(.865,.135,dark);line(sub,.93,.055,white);
  c.strokeStyle="#c8924a";c.lineWidth=4;c.strokeRect(9,9,w-18,h-18);
 }else if(n===5||n===10){
  band(.03,.93,white);line(brand,.125,.15,dark,'italic Georgia');
  image(.225,.762);
  band(.71,.23,dark);line(name,.82,.162,white,"800 Race");
  band(.94,.06,base);
 }else{
  image(.14,.91);band(0,.176,dark);
  line(brand,.091,.131,white,n===3?"800 Race":"italic Georgia");
  c.fillStyle=white;c.beginPath();c.moveTo(0,h*.662);c.lineTo(w,h*.612);c.lineTo(w,h*.88);c.lineTo(0,h*.88);c.fill();
  line(name,.768,.166,dark,"800 Race");line(sub,.936,.05,white);
 }
}
