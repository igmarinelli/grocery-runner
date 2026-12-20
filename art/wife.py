"""Model the home character, baking the supplied design sheet to vertex colors."""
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
# Rebuild with Blender in background mode. Only the baked result is shipped.
skin=mat('Warm skin','edb08b')
rose=mat('Rose gold','e6ba88',.26,.68)
knit=mat('Navy knit','263147')
cream=mat('Cream wool','f5ebd7')
binding=mat('Cuffs','1e283c')
buttons=mat('Horn','3a3b42',.36)
hair=mat('Walnut','422720')
high=mat('Chestnut','734631')
deep=mat('Espresso','2d1b19')
rootActor=obj('Wife')
look=pivot('WifeLook',rootActor,(0,0,.526))
arms=[]
n=212
def links(j,i):
    a=j*n+i
    c=j*n+(i+1)%n
    return (a,c,c+n,a+n)
def bump(x,y,a,d,w,h):return exp(-(((x-a)/w)**2+((y-d)/h)**2))
def span(levels,y):
    return [float(np.interp(y,[q[0] for q in levels],[q[i] for q in levels])) for i in range(1,len(levels[0]))]
# Face, jaw, throat and clavicle are a single continuous surface. Each ring
# carries a separately fitted portrait radius, head width, depth and offset.
levels=[
(87,7,9,11,-4),(94,34,41,46,-7),(110,65,75,78,-6),(134,89,101,108,-5),
(159,108,122,123,-4),(192,111,125,133,-4),(217,101,115,132,-1),
(235,90,106,130,0),(261,87,104,121,0),(285,85,101,116,2),
(306,80,95,111,3),(323,69,85,101,7),(341,55,72,93,9),
(356,42,60,81,12),(367,39,55,71,11),(379,40,52,61,7),
(393,44,55,63,4),(405,49,61,66,2),(417,61,77,78,2),(427,62,81,81,1)]
v=[];f=[];cols=[]
for j,y in enumerate(np.linspace(427,87,232)):
    r,w,d,off=span(levels,y)
    for i in range(n):
        a=i*2*pi/n; a-=.48*sin(a);u=sin(a);c=cos(a)
        x=r*u;ax=abs(x)
        z=off+d*abs(c)**.75*(1 if c>0 else -1)
        if c>0:
            z+=c*(25*bump(ax,y,0,277,19,17)+13*bump(ax,y,0,251,13,39)
                +7*bump(ax,y,15,279,10,9)-7*bump(ax,y,40,235,26,18)
                +5*bump(ax,y,44,197,35,13)+7*bump(ax,y,55,276,24,32)
                +10*bump(ax,y,0,312,43,17)+12*bump(ax,y,0,349,38,19)
                -7*bump(ax,y,0,373,32,12))
            # Remove the flat rim from the face before fitting real wire frames.
            rim=math.hypot(ax-47,y-240)
            if 29<rim<38:
                side=1 if x>=0 else -1
                col=tuple(np.interp(rim,[29,38],[a,b]) for a,b in zip(*[sample(2057+side*(47+(ax-47)*k/rim),240+(y-240)*k/rim) for k in (29,38)]))
            else:col=sample(2057+x,y)
        else:col=(hair if y<286 else skin).diffuse_color
        v.append((w*.001*u,-z*.001,.668+(235-y)*.00119))
        cols.append(col)
        if j:f.append(links(j-1,i))
bust=geometry('WifeBust',v,f,paint,rootActor,cols)
# Sweater and open cardigan. Project the knit from the model sheet and
# sculpt the placket, hem, collar, folds and button edge into the silhouette.
levels=[(-.143,128,.175,.131),(-.082,123,.171,.132),(.003,114,.157,.129),(.081,113,.154,.124),
(.157,117,.161,.132),(.229,124,.171,.143),(.311,128,.181,.135),(.344,135,.19,.124),
(.373,119,.165,.11),(.394,95,.128,.097),(.416,70,.089,.083),(.427,55,.065,.067)]
v=[];f=[];cols=[];n=176
for j,y in enumerate(np.linspace(-.143,.427,100)):
    r,w,d=span(levels,y)
    row=500+(.427-y)*587
    for i in range(n):
        a=i*2*pi/n;u=sin(a);c=cos(a)
        x=r*u
        ridge=.006*exp(-((abs(u)-.358)/.064)**2)*max(0,c)
        z=(d+ridge+.002*sin(x*.31+y*11)+.0017*sin(13*a+y*59))*c
        # The placket follows a single column of stitches through every ring.
        if c>.14 and abs(u)<.33:
            seam=sin(u*107)
            sheen=.91+.094*seam+.013*cos(x*2.15)-.12*abs(u)
            col=tuple(s*sheen for s in cream.diffuse_color[:3])+(1.,)
            z+=.0018*seam
        elif c>.14 and abs(u)<.458:
            col=binding.diffuse_color
            z+=.003
        elif c>.14:
            col=sample(407+(abs(u)-.458)*40,min(716,max(530,row)))
        else:col=knit.diffuse_color
        v.append((w*u,-z,y));cols.append(col)
        if j:f.append(links(j-1,i))
geometry('Cardigan',v,f,paint,rootActor,cols)
rows(rootActor,[(0,0,.397,.095,.089),(0,0,.403,.108,.087),(0,0,.432,.096,.082),(0,0,.446,.083,.077),(0,0,.45,.057,.058)],cream,n=64)
for j in range(-18,19):
    a=j*pi/39
    pipe(rootActor,[(.095*sin(a),-.088*cos(a),.404,.6),(.094*sin(a),-.086*cos(a),.423),(.081*sin(a),-.076*cos(a),.444,.62)],.0017,cream,3)
for sign in [-1,1]:
    pipe(rootActor,[(.342*sign*w,-.94*d-.007,y) for y,r,w,d in levels],.0035,binding)
for j in range(6):
    y=.302-j*.083
    r,w,d=span(levels,y)
    x=.391*w;z=.931*d+.009
    sphere(rootActor,(x,-z,y),(.010,.004,.010),buttons)
    for i in [-1,1]:sphere(rootActor,(x+.002*i,-z-.004,y),(.0013,.0009,.0013),cream,n=8)
# Long hair drapes over the back of the cardigan. Separate locks at the
# temple and shoulders allow small head turns without moving the whole torso.
sphere(look,(0,.053,.688),(.133,.118,.165),hair,n=36)
sphere(look,(0,.019,.773),(.122,.108,.069),hair,n=32)
rows(rootActor,[(0,.133,.079,.03,.008),(0,.131,.105,.117,.037),(0,.123,.165,.167,.063),
    (0,.122,.351,.169,.065),(0,.092,.512,.151,.078),(0,.070,.661,.126,.097),
    (0,.045,.737,.103,.071)],hair,n=64)
for s in [-1,1]:
    sphere(look,(s*.110,-.006,.625),(.021,.017,.041),skin)
    sphere(look,(s*.112,-.020,.624),(.010,.007,.023),mat('Ear'+str(s),'cd805e'))
    pipe(look,[(s*.108,-.023,.606,.3),(s*.118,-.025,.632),(s*.108,-.023,.649,.4)],.0036,skin)
    hoop=[(s*.112+.012*cos(i*pi/8),-.014,.587+.016*sin(i*pi/8)) for i in range(17)]
    pipe(look,hoop,.0022,rose)
    for j in range(9):
        a=j/8
        m=[deep,hair,high,hair][j%4]
        pipe(look,[(s*.027,.001,.838,.2),(s*(.093+.017*a),-.043+.051*a,.78,1),
          (s*(.116+.016*a),-.012+.068*a,.688,1.1),(s*(.126+.018*a),.03+.048*a,.558,1.1),
          (s*(.134+.014*a),.065+.055*a,.296+.034*a,.03)],.012,m)
        pipe(rootActor,[(s*.102,.079,.557,.4),(s*(.123+.019*a),.092,.397,1),
          (s*(.135+.017*a),.121,.265,1),(s*(.121+.018*a),.126,.122+.063*a,.03)],.012,m)
    # Thin, real circular rims and temples registered to the portrait.
    path=[]
    for j in range(41):
        a=j*2*pi/40
        x=s*(.048+.04*cos(a))
        path.append((x,-.153+.014*cos(a),.662+.038*sin(a)))
    pipe(look,path,.00148,rose)
    pipe(look,[(s*.087,-.139,.673),(s*.106,-.071,.675),(s*.117,-.002,.668),(s*.112,.012,.641)],.0019,rose)
pipe(look,[(-.011,-.163,.674),(0,-.165,.677),(.011,-.163,.674)],.0017,rose)
# A lock falls down the left front as in the supplied front elevation.
for j in range(11):
    a=j/10-.5
    pipe(rootActor,[(-.124+a*.03,-.001,.581,.49),(-.122+a*.037,-.023,.455,1),
      (-.117+a*.045,-.098,.361,1.1),(-.126+a*.049,-.129,.259,1),
      (-.118+a*.046,-.139,.187+.019*a,.04)],.009,[hair,deep,hair,high,hair][j%5])
# Resting elbows and independent forearms. Fingers curl toward the groceries.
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
    return geometry(m.name,points,faces,m,g,sub=1)
for s in [-1,1]:
    arm=pivot('LeftForearm' if s<0 else 'RightForearm',rootActor,(s*.262,-.143,.109)); arms.append(arm)
    sleeve(rootActor,[(s*.105,0,.358,.032),(s*.165,-.006,.323,.082),(s*.187,-.01,.288,.078),
      (s*.212,-.045,.23,.069),(s*.245,-.095,.148,.072),(s*.262,-.143,.11,.076),(s*.27,-.166,.091,.029)],knit)
    sleeve(arm,[(s*.258,-.079,.12,.021),(s*.26,-.116,.114,.076),(s*.264,-.161,.107,.079),
      (s*.263,-.212,.096,.073),(s*.248,-.287,.081,.066),(s*.232,-.358,.066,.059),(s*.218,-.393,.063,.051)],knit)
    sleeve(arm,[(s*.233,-.346,.068,.054),(s*.23,-.359,.066,.059),(s*.213,-.399,.064,.054),(s*.21,-.41,.063,.041)],binding)
    sphere(arm,(s*.19,-.432,.059),(.044,.075,.033),skin,(0,0,-.38*s))
    if s>0:
        sleeve(arm,[(.216,-.39,.065,.045),(.21,-.399,.062,.047),(.203,-.419,.061,.043)],cream)
        sphere(arm,(.21,-.403,.101),(.021,.023,.007),rose)
        sphere(arm,(.21,-.403,.105),(.018,.019,.005),deep)
    else:
        for i in range(14):
            a=i*2*pi/14
            sphere(arm,(-.204+.045*cos(a),-.413,.056+.037*sin(a)),(.01,.01,.01),[rose,high,cream][i%3],n=10)
    for j in range(4):
        x=s*(.144+.019*j);dy=.014*abs(j-1)
        pipe(arm,[(x+.016*s,-.451,.049,1.15),(x,-.482,.042,1),(x-.016*s,-.525+dy,.031,.94),(x-.025*s,-.542+dy,.021,.64)],.011,skin)
        sphere(arm,(x-.025*s,-.542+dy,.021),(.007,.009,.007),skin)
    sphere(arm,(s*.113,-.46,.027),(.010,.010,.011),skin)
    sphere(arm,(s*.157,-.428,.052),(.024,.027,.022),skin)
    pipe(arm,[(s*.162,-.426,.055,1.5),(s*.135,-.449,.043),(s*.113,-.46,.027,.75)],.014,skin)
# Batch each rigid part without baking the joints into the parent.
for parent in [rootActor,look,*arms]:
    parts=[o for o in parent.children if o.type in {'MESH','CURVE'} and o.name not in {'WifeBust','Cardigan'}]
    b.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    b.context.view_layer.objects.active=parts[0]
    b.ops.object.convert(target='MESH')
    b.ops.object.join()
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    b.context.object.name=parent.name+' details'
b.data.images.remove(ref)
b.ops.object.select_all(action='DESELECT')
b.ops.export_scene.gltf(filepath=str(root/'game'/'assets'/'Wife.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
