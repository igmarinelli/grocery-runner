import * as T from "three";
import { money } from "./market-data.js";

export function impulseDisplay({group,box,cyl,mesh,oval,panel,paint,lumber,metal,brushed,stock,shade}) {
  const skins=new Map();
  function label(p) {
    if(skins.has(p))return skins.get(p);
    const beer=p.kind==="beer";
    const map=paint(512,384,(c,w,h)=>{
      c.fillStyle="#"+p.color;c.fillRect(0,0,w,h);
      c.fillStyle="#fff3cd";
      c.fillRect(0,14,w,5);c.fillRect(0,h-19,w,5);
      c.textAlign="center";
      c.font="700 30px Georgia";
      c.fillText(beer?"L A K E   •   3 1 2":"W I C K   &   W I L D",256,79);
      c.font="italic bold 86px Georgia";
      c.fillText(p.name.split(" candle")[0],256,256,436);
      if(beer){
        c.beginPath();c.moveTo(60,174);
        for(const [x,y] of [[152,118],[190,140],[277,89],[346,148],[390,130],[458,174]])c.lineTo(x,y);
        c.fill();
      }else{
        for(let i=-3;i<=3;i++){
          c.beginPath();c.ellipse(256+i*22,138+9*Math.abs(i),10,31,i*.44,0,Math.PI*2);c.fill();
        }
      }
      c.font="bold 26px DM";c.fillText(beer?"CRAFT BEER   •   12 FL OZ":"SOY WAX   •   8 OZ",256,331);
    });
    skins.set(p,new T.MeshStandardMaterial({map,roughness:.48}));
    return skins.get(p);
  }
  function jar(p,parent,x,y,z){
    const g=group(x,y,z,parent);
    const beer=p.kind==="beer",r=beer?.055:.073;
    cyl(0,-.013,0,r,.183,beer?brushed:0xf9e8ca,g);
    cyl(0,-.1,0,r+.001,.012,brushed,g);
    cyl(0,.084,0,r,.022,beer?brushed:metal,g);
    if(beer){
      cyl(0,.096,0,.052,.009,brushed,g);
      oval(0,.102,0,.012,.002,.024,0x596566,g);
    }
    mesh(new T.CylinderGeometry(r+.001,r+.001,beer?.163:.105,32,1,true,-1.27,2.54),label(p),0,-.012,0,g);
    return g;
  }
  function flowers(g,s) {
    stock.block.push(box(0,.426,.072,s.width,.85,.66,lumber[4],g,.016));
    box(0,.866,.068,s.width+.04,.05,.694,lumber[2],g,.01);
    shade(0,.01,0,s.width*1.6,1.29,g);
    for(const p of s.products){
      panel(p.u,.732,.411,.682,.204,"#143d2d",[[p.name,.33,.31,"bold"],[money(p.cents),.72,.23]],g);
      for(const sign of [-1,1]){
        const bouquet=group(p.u+sign*.199,1.126,.133,g);
        cyl(0,-.094,0,.143,.274,0xc99a67,bouquet,.054);
        cyl(0,-.129,0,.094,.035,0x476042,bouquet,.083);
        for(let i=0;i<9;i++){
          const a=i*2.399+sign;
          const stalk=group(0,-.11,0,bouquet);
          stalk.rotation.order="YXZ";stalk.rotation.y=a;
          stalk.rotation.x=.14+.071*i;
          cyl(0,.159,0,.004,.29,0x427036,stalk);
          oval(0,.206,-.023,.024,.079,.011,0x55823e,stalk).rotation.x=-.58;
          const petals=group(0,.291,0,stalk);
          petals.rotation.x=.59;
          for(let j=0;j<13;j++){
            const t=j*Math.PI*2/13;
            const petal=oval(.039*Math.sin(t),.007,.039*Math.cos(t),.013,.008,.035,
              j%3?parseInt(p.color,16):p.i?0xffbad4:0xffdd59,petals);
            petal.rotation.y=t;
            petal.rotation.x=-.28;
          }
          oval(0,.012,0,.03,.018,.03,p.i?0xf9b538:0x59351c,petals);
        }
        stock.add(p,bouquet);
      }
    }
  }
  return {jar,flowers};
}
