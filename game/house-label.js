// House-brand ranges. Stamped panels, ingredients and flavor identify each SKU.
export function houseLabel(c,p,w,h){
  const n=p.station-16;
  const brand=["Daybreak","Prairie Mills","Stillwater","Trail Stop","Bellavista","Field & Farm","Lake 312","Purely","Port of Call","Sunday","Sunnyvale","Tidy"][n];
  const base="#"+p.color,cream="#fff7df",dark="#153831";
  const bg=c.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,base);bg.addColorStop(1,dark);
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.save();
  c.translate(w*.5,h*.48);
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);
    c.fillStyle="#fff6d414";
    c.beginPath();c.moveTo(0,0);c.lineTo(370,0);c.lineTo(370,21);c.fill();
  }
  c.restore();
  function text(msg,y,font,color=cream){c.fillStyle=color;c.textAlign="center";c.font=font;c.fillText(msg,w/2,y,w-38);}
  c.strokeStyle=cream;c.lineWidth=3;c.strokeRect(12,12,w-24,h-24);
  text(brand,75,"italic bold 49px Georgia");
  text(["CEREAL","BAKING","INFUSIONS","SNACKS","FINE GRAINS","HARVEST","SPARKLING","DAILY CARE","WORLD FOODS","BAKED TREATS","ORCHARD","HOUSEHOLD"][n],110,"bold 19px DM");
  c.fillStyle=cream;c.beginPath();c.arc(192,219,88,0,Math.PI*2);c.fill();
  for(let j=0;j<2;j++){
    c.save();c.translate(192,270);c.scale(j?-1:1,1);
    c.lineWidth=4;c.strokeStyle=dark;
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(42,-30,37,-100);c.stroke();
    for(let i=0;i<5;i++){
      c.fillStyle=i%2?base:dark;
      c.beginPath();c.ellipse(17+i*5,-18-i*17,8,18,-.56,0,7);c.fill();
      c.beginPath();c.ellipse(44+i*3,-19-i*16,6,16,.68,0,7);c.fill();
    }
    c.restore();
  }
  c.fillStyle=cream;c.fillRect(0,329,w,81);
  text(p.name.toUpperCase(),390,"italic 800 70px Race",dark);
  text("HOLY FOODS   •   "+(p.kind==="can"?"12 OZ":"MARKET SERIES"),449,"bold 21px DM");
}
