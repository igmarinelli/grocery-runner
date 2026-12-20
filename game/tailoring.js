import * as T from "three";

// Sweep the garment along its axis, with separate measurements for front
// and side, a drifting centreline and folds at the points of compression.
export function garment(rows, wrinkle=0, rib=0) {
  const pos=[],uv=[],index=[],n=rib?128:48;
  for(let j=0;j<rows.length;j++){
    const [y,w,d,z=0]=rows[j];
    for(let i=0;i<=n;i++){
      const a=i*2*Math.PI/n;
      const crease=wrinkle*(.58*Math.sin(a*7+y*13)+.28*Math.sin(a*13-y*18)+
        .74*Math.sin(y*132+a*3)*Math.exp(-(((y+.17)/.14)**2)))+rib*Math.sin(a*40);
      pos.push((w+crease)*Math.sin(a),y,z+(d+crease)*Math.cos(a));
      uv.push(i/n*2,y*2.4);
      const k=j*(n+1)+i;
      if(j&&i)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  return shape(pos,uv,index);
}
function shape(pos,uv,index){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function shopperProfile(k,cx){
  const pos=[],uv=[],index=[],n=80;
  const [eye,nose,lip,chin]=[[295,392,470,621],[322,423,495,625],[293,392,464,615]][k];
  const neck=[151,111,132][k],jaw=[173,159,171][k];
  const rows=[
    [0,74,65],[34,127,100],[93,177,123],[173,193,137],
    [237,188,140],[eye,177,137],[nose,181,137],[lip,174,126],
    [lip+37,jaw,117],[chin-50,neck,101],[chin-17,neck*.96,87],[chin+8,neck*.94,79],
    [chin+34,neck,78],[690,neck*1.04,81],[717,neck*1.23,91]
  ];
  for(let j=0;j<=104;j++){
    const y=717-j*717/104;
    const i=rows.findIndex(([a])=>a>=y);
    const [a,u,v]=rows[Math.max(i-1,0)], [b,w,d]=rows[i];
    const t=(y-a)/Math.max(1,b-a);
    const r=T.MathUtils.lerp(u,w,t);
    const depth=T.MathUtils.lerp(v,d,t)*.001;
    for(let m=0;m<n;m++){
      const angle=m*2*Math.PI/n;
      const x=r*Math.sin(angle), c=Math.cos(angle);
      const bump=(a,b,u,v)=>Math.exp(-(((Math.abs(x)-a)/u)**2+((y-b)/v)**2));
      const features=.033*bump(0,nose,42,37)+.016*bump(0,eye+26,26,78)
        -.01*bump(72,eye,48,36)+.012*bump(99,nose,53,52)
        +.013*bump(0,lip,70,44)+.023*bump(0,chin-31,68,43)
        -.008*bump(0,chin+14,58,25);
      const z=c>0?depth*c**.72+c*features:depth*c;
      pos.push(x*.00062,.681+(321-y)*.00061,z+.005);
      const tx=c>0?x:Math.sign(x)*r*(.991+.034*c);
      uv.push((cx+tx)/2172,1-y/724);
      if(j) {
        const id=j*n+m,next=j*n+(m+1)%n;
        index.push(id-n,next-n,next,id-n,next,id);
      }
    }
  }
  return shape(pos,uv,index);
}
