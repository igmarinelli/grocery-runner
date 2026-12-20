"""Kitchen portrait in Blender. Dimensions in the portrait rig correspond
to a twofold enlargement of the supplied 320 x 430 frontal head study.
Run Blender in background mode with this file as the Python entry point."""
import bpy as b
from math import pi,cos,sin,exp,sqrt
from mathutils import Vector
from pathlib import Path
import numpy as np
import sys,math
root=Path(__file__).resolve().parents[1]
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
ref=b.data.images.load(str(root/'private'/'references'/'wife.png'))
assert tuple(ref.size)==(2720,1530)
data=np.empty(2720*1530*4,dtype=np.float32)
ref.pixels.foreach_get(data)
pixels=data.reshape(1530,2720,4)[::-1]
def sample(x,y):
    # The reference is sampled only while authoring. No sheet is embedded.
    i,j=int(x),int(y)
    fx,fy=x-i,y-j
    a=pixels[j,i,:3]*(1-fx)+pixels[j,i+1,:3]*fx
    d=pixels[j+1,i,:3]*(1-fx)+pixels[j+1,i+1,:3]*fx
    return tuple(((1-fy)*a+fy*d)**2.2)+(1.,)
def obj(name,d=None,p=None,loc=(0,0,0)):
    ob=b.data.objects.new(name,d);sc.collection.objects.link(ob)
    ob.parent=p;ob.location=loc
    return ob
def pivot(name,parent,pos):
    o=obj(name,None,parent,Vector(pos)-parent.matrix_world.translation)
    b.context.view_layer.update()
    return o
def mat(name,hex,rough=.65,metal=0):
    m=b.data.materials.new(name)
    m.diffuse_color=tuple((int(hex[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.roughness=rough;m.metallic=metal
    m.use_nodes=True
    m.use_backface_culling=False
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Roughness'].default_value=rough
    shader.inputs['Metallic'].default_value=metal
    return m
paint=mat('Baked albedo','ffffff')
paint.use_nodes=True
vc=paint.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color'
paint.node_tree.links.new(vc.outputs[0],paint.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def local(g,point):
    return Vector(point)-g.matrix_world.translation
def geometry(name,pts,faces,m,g,colors=None,sub=0):
    d=b.data.meshes.new(name)
    off=g.matrix_world.translation
    d.from_pydata([Vector(p)-off for p in pts],[],faces)
    o=obj(name,d,g);d.materials.append(m)
    for f in d.polygons:f.use_smooth=True
    if colors:
        a=d.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for v,c in zip(a.data,colors):v.color=c
    if sub:
        mod=o.modifiers.new('Tailoring','SUBSURF');mod.levels=mod.render_levels=sub
    return o
def sphere(g,loc,size,m,rot=(0,0,0),n=20):
    b.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=14)
    o=b.context.object;o.parent=g;o.location=local(g,loc);o.scale=size;o.rotation_euler=rot;o.name=m.name
    o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    return o
def pipe(g,path,r,m,steps=6):
    d=b.data.curves.new('Trim','CURVE');d.dimensions='3D';d.resolution_u=steps;d.bevel_depth=r;d.bevel_resolution=1
    s=d.splines.new('BEZIER');s.bezier_points.add(len(path)-1)
    for q,p in zip(s.bezier_points,path):
        q.co=local(g,p[:3]);q.handle_left_type=q.handle_right_type='AUTO'
        if len(p)>3:q.radius=p[3]
    o=obj(m.name,d,g);d.materials.append(m);return o
def rows(g,levels,m,n=28,sub=1):
    v=[];f=[]
    for j,(x,y,z,wx,wy) in enumerate(levels):
        for i in range(n):
            t=2*pi*i/n;v.append((x+wx*sin(t),y-wy*cos(t),z))
            if j:
                a=(j-1)*n+i;k=(j-1)*n+(i+1)%n;f.append((a,k,k+n,a+n))
    f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
    return geometry(m.name,v,f,m,g,sub=sub)
from functools import lru_cache
import random
random.seed(52)
# The portrait axis points down the reference. Depth is positive forward.
scale=.00059
def pt(x,y,d):return (x*scale,-d*scale,.668+(354-y)*scale)
def tint(rgb):return tuple((max(0,min(i,255))/255)**2.2 for i in rgb)+(1.,)
def gauss(x,y,w,h):return exp(-((x/w)**2+(y/h)**2))
def smooth(a,b,t):
    t=min(1,max(0,(t-a)/(b-a)))
    return t*t*(3-2*t)
def lerp(a,b,t):return a+(b-a)*t
@lru_cache(maxsize=8192)
def profile(y):
    # Cubic interpolant through measured horizontal silhouette sections.
    p=[(42,8,7,-24),(66,101,93,-27),(122,156,151,-24),(191,179,187,-13),
       (286,178,207,-2),(352,176,198,0),(419,177,200,2),(485,165,190,5),
       (537,136,172,19),(580,89,133,44),(607,49,85,73),(618,20,45,95),(621,1,6,118)]
    i=next((k for k in range(len(p)-1) if p[k+1][0]>y),len(p)-2)
    a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(i+2,len(p)-1)]
    t=max(0,min(1,(y-b[0])/(c[0]-b[0])))
    return tuple(lerp(b[j],c[j],smooth(0,1,t))+t*(1-t)*(c[0]-b[0])*(
        (1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-b[j])/(d[0]-b[0])) for j in (1,2,3))
def depth(x,y):
    r,d,mid=profile(y)
    c=sqrt(max(0,1-(x/r)**2))
    x=abs(x)
    return mid+d*c**.72+c*(
        15*gauss(x-86,y-285,78,32)-19*gauss(x-82,y-354,62,39)
        +22*gauss(x-103,y-431,54,49)
        +28*gauss(x,y-392,24,76)+45*gauss(x,y-432,33,26)
        +17*gauss(x-33,y-442,15,14)-8*gauss(x-24,y-455,13,6)
        +6*gauss(x,y-453,11,13)-5*gauss(x,y-472,7,15)
        +17*gauss(x,y-503,91,57)-8*gauss(x-98,y-481,12,17)
        +14*gauss(x,y-581,58,33)-5*gauss(x,y-550,43,9))
def skinCol(x,y):
    x=abs(x)
    warmth=.76*gauss(x-125,y-436,51,43)+.55*gauss(x,y-441,39,23)
    shade=(.21*gauss(x-85,y-333,61,23)+.09*gauss(x-81,y-380,49,12)+
        .12*gauss(x-91,y-484,16,24)+.16*gauss(x,y-455,48,9)+.09*gauss(x,y-547,70,12)
        +.12*gauss(x-156,y-219,42,90)+.07*smooth(112,182,x))
    glow=gauss(x-42,y-202,99,102)*8
    return tint([v*(1-shade)+glow-warmth*k for v,k in zip([248,188,153],[5,65,57])])
actor=obj("Wife")
head=pivot("WifeLook",actor,(0,0,.543))
skin=mat("Peach","edaf8b",.61)
cheek=mat("Blush","d98571")
frame=mat("Champagne","d4ad81",.29,.43)
brown=mat("Chestnut","492d23")
rootHair=mat("Deep walnut","2b1d1b")
liner=mat("Espresso","2c1919")
rose=mat("Lip","b96157")
teeth=mat("Enamel","fff6e5",.36)
pupil=mat("Pupil","1e1310",.3)
glint=mat("Catchlight","fffbea",.18)
def dot(x,y,d,w,h,r,m,n=24):
    return sphere(head,pt(x,y,d),(w*scale,r*scale,h*scale),m,n=n)
def trace(path,w,m):
    return pipe(head,[(*pt(*p[:3]),*p[3:]) for p in path],w*scale,m)
def grid(name,n,k,fn,col=None,keys=(),parent=head,material=paint,flip=False):
    uv=[(i/n,j/k) for j in range(k+1) for i in range(n+1)]
    fs=[(a,a+n+1,a+n+2,a+1)[::(-1 if flip else 1)]
        for j in range(k) for i in range(n) for a in [j*(n+1)+i]]
    mesh=geometry(name,[fn(u,v,'') for u,v in uv],fs,material,parent,
        [col(u,v) for u,v in uv] if col else None)
    if keys:
        mesh.shape_key_add(name="Basis")
        for key in keys:
            block=mesh.shape_key_add(name=key)
            block.value=0.0
            for pair,(u,v) in zip(block.data,uv):pair.co=local(parent,fn(u,v,key))
    return mesh
def cranium(u,v,k=''):
    y=54+v*567
    r,d,m=profile(y)
    a=(u-.5)*2*pi
    a-=.42*sin(a)
    x=r*sin(a)
    if k=='color':
        return skinCol(x,y) if cos(a)>0 and y>124 else brown.diffuse_color
    z=depth(x,y) if cos(a)>0 else m+d*cos(a)
    if k=='Jaw':
        y+=14*smooth(476,601,y);z-=3*smooth(525,610,y)
    return pt(x,y,z)
grid('Face jaw and nose',144,135,cranium,lambda u,v:cranium(u,v,'color'),['Jaw'])
# A separate throat slides under the jaw. Its top intersects beneath the
# mandible at every supported head angle.
rows(actor,[(0,.001,.377,.092,.084),(0,0,.422,.063,.055),(0,0,.468,.049,.051),
            (0,-.013,.528,.052,.059),(0,-.014,.594,.068,.071)],skin,n=48)
for s in [-1,1]:
    dot(s*183,402,8,26,62,23,skin)
    dot(s*187,403,26,14,39,9,cheek)
    trace([(s*191,437,28,.2),(s*203,396,25),(s*196,369,29),(s*180,380,34,.5)],5,skin)
    trace([(s*(180+10*cos(i*pi/12)),465+16*sin(i*pi/12),29) for i in range(25)],2.5,frame)
    trace([(s*x,y,depth(x,y)+1,w) for x,y,w in [(14,454,.2),(23,451,1),(32,452,.74),(37,454,.08)]],2.65,mat('Nostril','8a4131'))
# Two separately constructed orbital assemblies. A convex sclera and curved
# iris sit underneath overlapping, fully animated upper and lower eyelids.
for s in [-1,1]:
    def eyeD(x,y):
        dx=x-81
        return 189-.315*dx-.0077*dx*dx-.009*(y-353)**2
    def eye(u,v,k=''):
        x=81+(u-.5)*106
        edge=368-14*u
        shape=sin(pi*u)**.6
        y=lerp(edge-42*shape-1,edge+17*shape+1,v)
        return pt(s*x,y,eyeD(x,y))
    grid('Sclera',32,20,eye,lambda u,v:tint([255*(.78+.22*sin(pi*u)),242*(.74+.26*sin(pi*u)),224*(.7+.3*sin(pi*u))]),flip=s<0)
    def disk(u,v,k):
        x=79+23*v*cos(2*pi*u);y=354+23*v*sin(2*pi*u)
        if k=='LookDown':y+=7
        if k=='LookAside':x+=5*s
        return pt(s*x,y,eyeD(x,y)+1.2+1.6*(1-v*v))
    def iris(u,v):
        c=sin(201*u)*.08+sin(93*u)*.06+sin(485*u)*.05
        bright=(.89+.31*sin(u*2*pi)+c)*(1-.69*smooth(.8,1,v))
        if v<.59:return tint((31,20,16))
        return tint([q*bright for q in (115,65,39)])
    grid('Hazel iris',70,14,disk,iris,['LookDown','LookAside'],flip=s>0)
    for dx,dy,r in [(8,-7,4.2),(-7,8,1.35)]:
        x=79+dx;y=354+dy
        dot(s*x,y,eyeD(x,y)+4,r,r,.85,glint,n=12)
    def lid(u,v,k,top=True):
        # The skin meets at a curved lash line instead of scaling the eye.
        x=81+(u-.5)*108
        shape=max(0,sin(pi*u))**.61
        topY=368-14*u-36*shape
        lowerY=368-14*u+15*shape
        start=topY if top else lowerY
        if k=='Blink':start=368-14*u+7*shape+(1 if top else -1)
        if k=='Wide':start+=(-6 if top else 2)*shape
        if k=='Squint':start+=(9 if top else -7)*shape
        edge=286 if top else 431
        X=x+(u-.5)*38*v
        y=lerp(start,edge,v)
        Z=depth(X,y)
        edgeD=eyeD(x,start)+4-depth(x,start)
        fade=min(1,v+.45*abs(2*u-1)**2)
        z=Z-.68+(edgeD+1)*(1-smooth(.03,.94,fade))*(1-smooth(.58,1,abs(2*u-1)))
        if not top:z+=.8*sin(2*pi*v)
        if top:
            # Wrap the entire upper lid over the cornea, including during
            # closure. Keep the highest eyelid ridge below the lash line.
            z=max(z,eyeD(X,y)+9.1-28*smooth(.53,.87,v)-37*smooth(.83,1,abs(2*u-1)))
        if k=='color':
            c=skinCol(X,y)
            k=(.74+.26*smooth(0,.35,v)) if top else (1-.12*gauss(v-.21,0,.091,1))
            return tuple(t*k for t in c[:3])+(1.,)
        return pt(s*X,y,z)
    for top in [True,False]:
        grid('Upper lid' if top else 'Lower lid',40,14,lambda u,v,k:lid(u,v,k,top),
             lambda u,v:lid(u,v,'color',top),['Blink','Wide','Squint'],flip=(s>0)==top)
    def lashes(u,v,k):
        p=Vector(lid(u,0,k))
        p.y-=.0017
        p.z+=scale*(v-.5)*(2+5*sin(pi*u)+4*u)
        if u>.875:p.x+=s*.005*smooth(.875,1,u)
        return p
    grid("Lash line",44,2,lashes,keys=['Blink','Wide','Squint'],material=liner,flip=s>0)
    for i in range(5):
        def lash(u,v,k):
            p=Vector(lashes(.76+.045*i,.55,k))
            p.x+=s*.007*v
            p.y-=.002*v
            p.z+=.0013*(u-.5)*(1-v)-.001*v+.006*v*v
            return p
        grid('Lash',2,5,lash,keys=['Blink','Wide','Squint'],material=liner,flip=s>0)
    def brow(u,v,k):
        x=36+118*u
        y=286+24*u-21*sin(pi*u)**.72+(v-.5)*(20*(1-u**2)+1)*smooth(0,.09,u)**.5
        if k=='Raise':y-=17*(1-.41*u)
        if k=='Worry':y-=23-35*u
        if k=='Arch' and s<0:y-=19*sin(pi*u)**.45
        return pt(s*x,y,depth(x,y)+1+3*sin(pi*v))
    grid('Brow',56,8,brow,lambda u,v:tint([i*(.89+.12*sin(119*u+5*v)+.1*v) for i in (84,51,40)]),
        ['Raise','Worry','Arch'],flip=s<0)
    # Beveled oval frames and separate hinge, temple and clear nose pads.
    trace([(s*(94+67*cos(i*pi/24)),367+64*sin(i*pi/24),238-21*cos(i*pi/24)) for i in range(49)],2.45,frame)
    trace([(s*158,345,218),(s*178,344,180),(s*187,353,24),(s*181,377,3)],3.5,frame)
    dot(s*162,345,218,10,4,4,frame)
    dot(s*32,378,250,5,8,4,frame)
trace([(-31,344,256),(0,337,260),(31,344,256)],2.85,frame)
# The cheeks join a mobile pair of lips over a curved oral cavity. All
# contours share their end points so the corners stay sealed during dialogue.
phonemes=['Smile','Frown','AA','EE','OO','OH','FV','L','TH','MBP']
def lips(u,k):
    width,openY,lift,rounding,upper={
        'Smile':(86,24,16,0,10),'Frown':(71,1,-9,0,0),'AA':(79,48,9,0,6),
        'EE':(82,17,13,0,8),'OO':(36,21,2,11,5),'OH':(48,38,4,8,7),
        'FV':(73,9,4,2,5),'L':(72,29,7,0,8),'TH':(74,19,7,0,5),
        'MBP':(74,.2,6,2,0)}.get(k,(79,1,7,0,0))
    x=2*u-1
    g=max(0,1-x*x)**.86
    top=505-lift*x*x-upper*g
    return width*x,top,top+openY*g,rounding*g
def oral(x,y):return 216-.0051*x*x-.0014*(y-500)**2+5*smooth(51,80,abs(x))-.0055*max(0,y-509)**2
def mouth(u,v,k):
    x,a,b,d=lips(u,k)
    y=lerp(a,b,v)
    return pt(x,y,oral(x,y)+d+2.0)
grid('Mouth cavity',54,12,mouth,keys=phonemes,material=mat('Inside mouth','410e16'))
for top in [True,False]:
    def surround(u,v,k):
        x,a,b,d=lips(u,k)
        w=u*2-1;h=max(0,1-w*w)**.62
        start=a if top else b
        inner=v<.4
        if inner:
            t=v/.4;X=x+4*t*w*h
            y=start+(-1 if top else 1)*(1+(9 if top else 14)*h)*t
            if top:y-=2.2*sin(8*w)**2*h*t
            z=oral(X,y)+d+2.4+(5.6*(1-t)+2.35*sin(pi*t))*h
        else:
            t=(v-.4)/.6;X=lerp(x+4*w*h,(115 if top else 97)*w,t)
            y=lerp(start+(-1 if top else 1)*(1+(9 if top else 14)*h)-(2.2*sin(8*w)**2*h if top else 0),449 if top else (572-76*w*w),t)
            Z=depth(X,y)
            influence=(1-smooth(.68,1,abs(w)))*(1-smooth(0,.95,t))
            z=Z-.48+influence*(max(-2,min(oral(X,y)+2+d-Z,11+d))+.4)
            if not top:z=lerp(z,Z-.4,smooth(.06,.68,t))
            z-=1.4*smooth(.87,1,abs(w))
            if top:z=lerp(z,Z-.4,smooth(.01,.65,t))
            z-=1.1*smooth(.57,.93,abs(w))*smooth(.05,.46,t)
        if k=='color':
            if inner:return tint([i*(.77+.22*sin(pi*v/.4)) for i in ((185,94,83) if top else (237,143,130))])
            rgb=skinCol(X,y)
            return tuple(c*(1-(.13 if top else .067)*(1-smooth(0,.62,t))) for c in rgb[:3])+(1.,)
        return pt(X,y,z)
    grid('Upper lip' if top else 'Lower lip',60,20,surround,lambda u,v:surround(u,v,'color'),phonemes,flip=top)
    # Each tooth is curved in both axes and moves under the lip line.
    for sign in (-1,1):
        for i in range(4):
            def tooth(u,v,k):
                xx=sign*([0,21,39,54][i]+[21.12,18.12,15.12,13][i]*u)
                width=lips(1,k)[0]
                x=xx*min(1,width/74)
                a,lo,hi,d=lips((x/width+1)/2,k)
                amount=(1 if top else (.14 if k=='AA' else .0))*{'Smile':1,'EE':.79,'AA':.69,'OO':0,'OH':.22,'L':.54,'TH':.48,'FV':.58}.get(k,0)
                ht=min((hi-lo)*(.975 if top else .09),amount*(24-i*1.72)*(1-.07*(abs(u-.5)*2)**10))
                y=lo+ht*v if top else hi-ht*v
                return pt(x,y,oral(x,y)+d+4+.26*sin(pi*u)+.56*sin(pi*v))
            grid('Upper tooth' if top else 'Lower tooth',7,6,tooth,lambda u,v:tint([q*(.94+.037*sin(pi*u)**.5-.032*i) for q in [255,250,242]]),phonemes,flip=(sign<0)==top)
def tongue(u,v,k):
    x,a,b,d=lips(.34+.32*u,k)
    h={'TH':.84,'L':.9,'AA':.27,'OH':.16}.get(k,0)
    y=b-(b-a)*h*v*sin(u*pi)**.65
    return pt(x,y,oral(x,y)+d+9)
grid("Tongue",16,7,tongue,keys=phonemes,material=mat('Tongue','bb5559'),flip=True)
# Center part. Each sweep has its own root, satin ridge and tip. Use the
# reference hair palette to carry fine strand contrast across the locks.
def interp(seq,t):
    t=min(.999999,max(0,t))*(len(seq)-1)
    i=int(t);f=t-i
    return [lerp(b,c,smooth(0,1,f))+.5*f*(1-f)*((1-f)*(c-a)+f*(b-d)) for a,b,c,d in zip(seq[max(0,i-1)],seq[i],seq[i+1],seq[min(i+2,len(seq)-1)])]
dot(0,255,-78,218,190,188,rootHair,48)
rows(actor,[(0,.118,.10,.123,.046),(0,.118,.16,.173,.058),(0,.121,.4,.163,.077),(0,.083,.651,.133,.085),(0,.047,.773,.123,.078)],brown,56)
for s in [-1,1]:
    def sweep(u,v,k):
        x0=22+s*.36
        edge=[(x0,156,164),(s*67,166,160),(s*115,201,122),(s*154,267,95),(s*174,336,50),(s*178,426,-10),(s*166,542,-28),(s*164,660,-90),(s*182,766,-134),(s*172,946,-138),(s*183,1176,-156)]
        outer=[(x0,85,-106),(s*97,81,-97),(s*168,125,-92),(s*211,206,-67),(s*232,322,-43),(s*240,445,-63),(s*247,542,-75),(s*253,660,-85),(s*263,783,-98),(s*288,947,-105),(s*283,1199,-132)]
        v0=v*(1+.024*cos(u*21)*v**6)
        a,b=interp(edge,v0),interp(outer,v0)
        x,y,z=[lerp(e,o,u) for e,o in zip(a,b)]
        z+=(107-79*smooth(.28,.65,v))*sin(pi*u)**.8+1.5*sin(58*u+v*5)
        y-=sin(pi*u)**.7*(58-41*smooth(0,.32,v)) + 11*gauss(v-.089,u-.5,.078,.47)
        y+=21*gauss(v,u-.64,.028,.39)
        z-=17*gauss(v,u-.21,.018,.53)
        y-=13*gauss(v-.046,u-.38,.05,.36)
        if k=='color':
            shine=1.09+.13*sin(92*u+v*4)+.21*sin(199*u)+.18*sin(421*u)+.16*cos(v*19+u*4)
            base=sample(1989+u*26,131+v*21)
            return tuple(min(1,(val*.45+sw*.55)*shine) for val,sw in zip(base[:3],tint([90,53,39])))+(1.,)
        return pt(x,y,z)
    grid('Walnut hair',106,64,sweep,lambda u,v:sweep(u,v,'color'),flip=s>0)
    for i in range(7):
        path=[(*sweep(.04+.145*i,j/24,''),(.18 if j==24 else .85)) for j in range(25)]
        pipe(head,path,.0007,brown,2)
    if s<0:
        def forelock(u,v,k):
            x,y,z=interp([(-182,310,64),(-192,420,23),(-180,580,59),(-180,700,95),(-186,795,164),(-208,937,234),(-221,1086,227),(-216,1202,195)],v)
            x+=(u-.5)*(39+71*v)
            z+=19*sin(pi*u)+2*sin(55*u)
            y-=19*sin(13*u+1)*v**6+18*abs(2*u-1)**2*v**5
            if k=='color':
                return tint([q*(.91+.1*sin(81*u)+.12*sin(213*u+v)+.08*cos(31*u)+.12*cos(15*v)) for q in (83,50,35)])
            return pt(x,y,z)
        grid('Over shoulder lock',80,47,forelock,lambda u,v:forelock(u,v,'color'),parent=actor)
# Sleeve blocks are fitted around new wrist and elbow pivots.
cream=mat('Ivory rib','fff5e3')
navy=mat("Navy merino","253149",.9)
cuff=mat("Placket","192438")
button=mat("Horn buttons","313340",.42)
nail=mat("Polished nail","fac0aa",.43)
bodice=[(-.148,.168,.126),(-.035,.162,.135),(.064,.151,.117),(.143,.159,.124),
        (.242,.179,.151),(.283,.177,.142),(.34,.181,.113),(.372,.158,.095),
        (.394,.117,.082),(.411,.079,.065),(.419,.06,.053)]
def body(u,v,k):
    t=2*pi*u-pi
    y,w,d=interp(bodice,v)
    x=w*sin(t);z=d*cos(t)
    opening=.048+.025*smooth(.28,.413,y)
    cable=max(0,cos(t))*(1-smooth(opening-.002,opening,abs(x)))
    rib=.0012*cos(x*610)
    ridge=gauss(abs(x)-opening-.012,0,.012,1)*max(0,cos(t))
    fold=sin(14*t+y*47)*.0019+.0012*cos(46*t+21*y)
    z+=rib*cable+ridge*.009+fold
    if k=='color':
        if cos(t)>0 and abs(x)<opening:return tint([q*(.93+rib*55) for q in (255,246,225)])
        if ridge>.27:return cuff.diffuse_color
        c=sample(407+((u*25)%1)*22,min(709,534+(1-v)*214))
        return tuple(.52*a+.48*b for a,b in zip(navy.diffuse_color,c))
    return (x,-z,y)
grid('Cable cardigan',196,77,body,lambda u,v:body(u,v,'color'),parent=actor,flip=True)
rows(actor,[(0,0,.378,.083,.086),(0,0,.391,.089,.092),(0,0,.41,.078,.073),
            (0,0,.423,.064,.067),(0,0,.428,.048,.057)],cream,52)
for i in range(-19,20):
    a=pi*i/39
    pipe(actor,[(.085*sin(a),-.09*cos(a),.39,.7),(.078*sin(a),-.081*cos(a),.405),(.061*sin(a),-.068*cos(a),.424,.42)],.00194,cream,3)
for s in (-1,1):
    def binding(u,v,k):
        y,w,d=interp(bodice,v*.895)
        x=.045+.025*smooth(.28,.413,y)+.028*u
        z=d*sqrt(max(.02,1-(x/w)**2))+.011+.003*sin(pi*u)+.00085*sin(u*75)
        return (s*x,-z,y)
    band=grid("Button band",32,87,binding,material=cuff,parent=actor,flip=s>0)
    uv=band.data.uv_layers.new()
    for loop in band.data.loops:
        j,i=divmod(loop.vertex_index,33)
        uv.data[loop.index].uv=(i*.022, j*.12)
for j in range(6):
    y=.322-.078*j
    z=float(np.interp(y,[q[0] for q in bodice],[q[2] for q in bodice]))
    x=.063+.016*smooth(.28,.413,y)
    z=sqrt(z*z-(x*.76)**2)+.018
    sphere(actor,(x,-z,y),(.0095,.004,.0095),button)
    for i in [-1,1]:sphere(actor,(x+i*.0022,-z-.004,y),(.001,.0008,.001),cream,n=8)
def sleeve(g,path,m):
    points=[];faces=[];size=28
    for j,(x,y,z,r) in enumerate(path):
        axis=(Vector(path[min(j+1,len(path)-1)][:3])-Vector(path[max(0,j-1)][:3])).normalized()
        a=(Vector((1,0,0))-axis*axis.x).normalized();d=axis.cross(a)
        for i in range(size):
            t=2*pi*i/size
            point=Vector((x,y,z))+(cos(t)*a+sin(t)*d)*(r+.0015*sin(t*9+j))
            points.append(point)
            if j:
                k=(j-1)*size+i;p=(j-1)*size+(i+1)%size
                faces.append((k,p,p+size,k+size))
    o=geometry(m.name,points,faces,m,g,sub=1)
    if m in [navy,cuff]:
        uv=o.data.uv_layers.new()
        for loop in o.data.loops:
            j,i=divmod(loop.vertex_index,size)
            uv.data[loop.index].uv=(i*8/size, j*.91)
    return o
arms=[]
for s in [-1,1]:
    arm=pivot('LeftForearm' if s<0 else 'RightForearm',actor,(s*.262,-.143,.109)); arms.append(arm)
    sleeve(actor,[(s*.105,0,.358,.032),(s*.165,-.006,.323,.082),(s*.187,-.01,.288,.078),
      (s*.212,-.045,.23,.069),(s*.245,-.095,.148,.072),(s*.262,-.143,.11,.076),(s*.27,-.166,.091,.029)],navy)
    sleeve(arm,[(s*.258,-.079,.12,.021),(s*.26,-.116,.114,.076),(s*.264,-.161,.107,.079),
      (s*.263,-.212,.096,.073),(s*.248,-.287,.081,.066),(s*.232,-.358,.066,.059),(s*.218,-.393,.063,.051)],navy)
    sleeve(arm,[(s*.233,-.346,.068,.054),(s*.23,-.359,.066,.059),(s*.213,-.399,.064,.054),(s*.21,-.41,.063,.041)],cuff)
    wrist=pivot("LeftHand" if s<0 else "RightHand",arm,(s*.209,-.402,.062))
    arms.append(wrist)
    sleeve(wrist,[(s*.217,-.376,.062,.025),(s*.204,-.409,.061,.031),
      (s*.19,-.444,.058,.043),(s*.179,-.462,.052,.045),(s*.173,-.477,.051,.035),
      (s*.168,-.485,.05,.024)],skin)
    sphere(wrist,(s*.178,-.463,.058),(.043,.043,.023),skin,(0,0,-.32*s))
    if s>0:
        sleeve(arm,[(.216,-.39,.065,.044),(.21,-.399,.062,.047),(.203,-.414,.061,.043)],cream)
        sphere(arm,(.21,-.403,.101),(.021,.023,.007),frame)
        sphere(arm,(.21,-.403,.106),(.018,.019,.005),rootHair)
    else:
        for i in range(15):
            a=i*2*pi/15
            sphere(arm,(-.204+.039*cos(a),-.414,.061+.034*sin(a)),(.009,.009,.009),[frame,rose,cream][i%3],n=12)
    for j in range(4):
        x=s*(.143+.020*j)
        dy=[.004,0,.005,.017][j];r=[.010,.011,.010,.009][j]
        end=x-.025*s
        pipe(wrist,[(x+.010*s,-.461,.056,1.26),(x,-.487,.051,1.04),(x-.016*s,-.524+dy,.039,.92),(end,-.54+dy,.023,.78)],r,skin)
        sphere(wrist,(end,-.54+dy,.023),(r*.8,r*.8,r*.8),skin)
        sphere(wrist,(end+.002*s,-.541+dy,.029),(.0055,.007,.003),nail,(.8,-s*.13,-s*.38))
    sphere(wrist,(s*.147,-.44,.05),(.022,.031,.023),skin,(0,0,-s*.46))
    pipe(wrist,[(s*.161,-.426,.055,1.24),(s*.134,-.448,.045),(s*.112,-.467,.033,.78)],.014,skin)
    sphere(wrist,(s*.112,-.467,.033),(.011,.011,.011),skin)
    sphere(wrist,(s*.11,-.468,.042),(.006,.007,.003),nail)
# A seamless stockinette swatch. Each chevron alternates thread direction.
Y,X=np.mgrid[0:256,0:256]/32
grain=np.random.default_rng(42).normal(0,.026,X.shape)
lightness=1+.082*np.sin(2*pi*(Y+abs(X%1-.5)))+.055*np.cos(2*pi*X)+grain
for m,rgb in [(navy,[38,49,72]),(cuff,[24,34,53])]:
    # Bake the dye into the RGB image so the Blender material and its
    # GLTF counterpart use identical colors with no node-graph assumptions.
    texture=b.data.images.new(m.name+" stockinette",width=256,height=256)
    rgba=np.stack([lightness*(v/255) for v in rgb]+[np.ones_like(X)],axis=-1).clip(0,1)
    texture.pixels.foreach_set(rgba.astype(np.float32).reshape(-1))
    texture.pack()
    tree=m.node_tree
    tex=tree.nodes.new('ShaderNodeTexImage');tex.image=texture
    tree.links.new(tex.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
# Preserve shape keys. Merge only the rigid trim in each articulated joint.
for parent in [actor,head,*arms]:
    parts=[o for o in parent.children if o.type=='CURVE' or (o.type=='MESH' and not o.data.shape_keys and not o.data.color_attributes)]
    if not parts:continue
    b.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    b.context.view_layer.objects.active=parts[0]
    b.ops.object.convert(target='MESH')
    b.ops.object.join()
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    joined=b.context.object
    joined.name=parent.name+' details'
    if parent.name.endswith('Hand'):
        d=joined.data
        a=d.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for q in a.data:q.color=(1,1,1,1)
        for f in d.polygons:
            if d.materials[f.material_index]!=skin:continue
            for i in f.vertices:
                x,y,z=d.vertices[i].co
                warmth=gauss(y+.122,z+.029,.058,.046)
                shade=.9+.1*smooth(-.04,.018,z)
                a.data[i].color=tint([shade*q for q in (248,183-19*warmth,143-14*warmth)])
        for i,m in enumerate(d.materials):
            if m==skin:d.materials[i]=paint
head.scale=(1.092,1.052,1.038)
head.location.z-=.022
b.data.images.remove(ref)
b.ops.object.select_all(action='DESELECT')
b.ops.export_scene.gltf(filepath=str(root/'game'/'assets'/'Wife.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_morph_normal=True)
sc.world=b.data.worlds.new("Warm studio")
sc.world.color=(.49,.48,.45)
def light(loc,energy,size):
    d=b.data.lights.new("Softbox","AREA");d.energy=energy;d.shape='DISK';d.size=size
    o=obj("Softbox",d,loc=loc);o.rotation_euler=(Vector((0,0,.55))-o.location).to_track_quat('-Z','Y').to_euler()
light((-1.4,-1.7,2.1),54,1.34)
light((1.1,-1.1,1.08),26,1.9)
light((.92,.86,1.24),45,1.03)
camera=obj("Character study",b.data.cameras.new("Portrait"),loc=(0,-1.56,.64))
camera.rotation_euler=(Vector((0,0,.602))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.lens=83;sc.camera=camera
sc.render.engine="CYCLES";sc.cycles.samples=6;sc.cycles.use_denoising=True
sc.view_settings.view_transform="Standard"
sc.render.resolution_x=800;sc.render.resolution_y=720;sc.render.resolution_percentage=100
for block in b.data.shape_keys:
    if 'Smile' in block.key_blocks:block.key_blocks['Smile'].value=1
b.context.preferences.filepaths.save_version=0
(root/'dist'/'art').mkdir(parents=True,exist_ok=True)
b.ops.wm.save_as_mainfile(filepath=str(root/'dist'/'art'/'Wife.blend'))
sc.render.filepath='/tmp/Wife-Rebuild.png'
b.ops.render.render(write_still=True)
