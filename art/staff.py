"""Model the market staff. Run with Blender in background mode."""
import bpy as b
from math import sin, cos, pi, exp, sqrt
from random import Random
from mathutils import Vector
from pathlib import Path
import sys

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'art'))
from bust import sculpt, elbow_mesh
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
rng=Random(43)
def node(name,parent=None,pos=(0,0,0),geo=None):
    ob=b.data.objects.new(name,geo)
    sc.collection.objects.link(ob)
    ob.parent=parent
    ob.location=pos
    return ob
def mat(name,value,metal=0):
    m=b.data.materials.new(name)
    m.diffuse_color=tuple((int(value[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.roughness=.54
    m.metallic=metal
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Roughness'].default_value=m.roughness
    shader.inputs['Metallic'].default_value=metal
    return m
def geo(parent,name,verts,faces,m,uv=None):
    me=b.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.materials.append(m)
    if uv:
        layer=me.uv_layers.new()
        for loop in me.loops:
            layer.data[loop.index].uv=uv[loop.vertex_index]
    for f in me.polygons:f.use_smooth=True
    return node(name,parent,geo=me)
def grid(n,k):
    return [(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(k-1) for i in range(n)]
def form(parent,name,rows,m,n=40):
    verts=[]
    for z,rx,ry,y in rows:
        for i in range(n):
            t=i*2*pi/n
            verts.append((rx*sin(t),y-ry*cos(t),z))
    return geo(parent,name,verts,grid(n,len(rows)),m)
def ell(g,pos,r,m,name='Tailoring',n=16):
    rows=[(r[2]*sin(i*pi/n),r[0]*cos(i*pi/n),r[1]*cos(i*pi/n),0) for i in range(-n//2,n//2+1)]
    a=form(g,name,rows,m,n)
    a.location=pos
    return a
def segment(g,a,bp,r,m):
    v=Vector(bp)-Vector(a)
    o=ell(g,(Vector(a)+Vector(bp))/2,(r,r,v.length/2+r*.67),m)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o
def hoop(g,pos,r,t,m):
    vs=[]
    for j in range(8):
        for i in range(32):
            a=2*pi*i/32
            h=r+t*cos(j*pi/4)
            vs.append((h*sin(a),t*sin(j*pi/4),h*cos(a)))
    o=geo(g,'Jewelry',vs,[tuple(k%256 for k in f) for f in grid(32,9)],m)
    o.location=pos
    return o
face=mat('Portrait','ffffff')
face.use_nodes=True
tex=face.node_tree.nodes.new('ShaderNodeTexImage')
tex.image=b.data.images.load(str(root/'art'/'Staff.png'))
face.node_tree.links.new(tex.outputs['Color'],face.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
hair=mat('Natural curls','241819')
light=mat('Chestnut curls','3c2621')
brass=mat('Brass','dcb065',.56)
green=mat('Canvas','134834')
edge=mat('Binding','246349')
dark=mat('Denim','1f2430')
for male,name in [(True,'Leon'),(False,'Joy')]:
    actor=node(name)
    shirt=mat(name+' uniform','f5dac7' if male else 'bda08d')
    skin=mat(name+' skin','954728' if male else 'ad5531')
    h=1.69 if male else 1.629
    head=node(name+'Look',actor,(0,-.013,h))
    sculpt(geo,grid,actor,name,face,h)
    ell(head,(0,.054,.041),(.127 if male else .121,.112,.148),hair,n=32)
    if male:
        for i in range(220):
            a=i*2.4;r=sqrt(i/220)
            ell(head,(.101*r*sin(a),.038+.094*r*cos(a),.148+.043*(1-r*r)),(.014,.014,.011),rng.choice([hair,hair,light]),n=10)
    else:
        ell(head,(0,.042,.193),(.165,.142,.118),hair,n=24)
        for i in range(256):
            a=i*2.4;z=2*i/256-1;r=sqrt(1-z*z)
            size=rng.uniform(.009,.021)
            ell(head,(.155*r*sin(a),.04+.12*r*cos(a),.187+.103*z),(size,size,size),rng.choice([hair,hair,light]),n=10)
        pts=[];uv=[]
        for j in range(49):
            a=pi*(j/48-.5)
            for i in range(80):
                t=i*pi/40
                r=cos(a)*(1+.024*sin(t*16+3*a)*sin(20*a))
                pts.append((.17*r*sin(t),.034-.143*r*cos(t),.19+.119*sin(a)+.0023*cos(18*t)*cos(a)))
                uv.append(((1160+164*r*sin(t))/1536,1-(139-83*sin(a))/1024))
        geo(head,'Puff',pts,grid(80,49),face,uv)
    for s in [-1,1]:
        x=s*(.129 if male else .114)
        ell(head,(x,.003,-.024),(.022,.016,.046),skin)
        if not male:hoop(head,(x,-.013,-.081),.021,.0036,brass)
    for s in [-1,1]:
        ell(head,(s*(.132 if male else .118),-.012,-.026),(.012,.006,.029),mat(name+' ear shadow','843f26'))
    w=.281 if male else .226
    sh=h-(.268 if male else .235)
    # Drape the lower bib from the last portrait loop, with gravity folds.
    n=112
    pts=[];uv=[]
    start=h-(1016-(351 if male else 424))*(.000776 if male else .000796)
    for j in range(41):
        q=j/40
        for i in range(n):
            t=2*pi*i/n; u=sin(t); c=cos(t)
            width=(.246 if male else .211)*(1-.13*sin(q*pi))
            depth=(.171 if male else .172)-.014*sin(q*pi)
            drape=.005*sin(15*t+3*q)*sin(pi*q)+.004*sin(9*t-4*q)*sin(2*pi*q)
            pts.append(((width+drape)*u,-(depth+drape)*abs(c)**.78*(1 if c>0 else -1),.622+(start-.622)*q))
            uv.append((((384 if male else 1166)+u*(220 if male else 153))/1536,1-(990+26*cos((q-1)*pi*6))/1024))
    geo(actor,'Canvas drape',pts,grid(n,41),face,uv)
    for s in [-1,1]:
        segment(actor,(s*.105,0,.8),(s*.119,0,.06),.099,dark)
        elbow=Vector((s*(w+.037),-.105,1.067))
        shoulder=Vector((s*(w-.027),0,sh-.099))
        # Sew a flared cuff around the upper arm, clear of the elbow pivot.
        r=.095 if male else .078
        joint=shoulder-elbow
        sleeve=form(actor,'Rolled sleeve',[(t*joint.length,r*sz,r*sz,0) for t,sz in [
            (.32,.65),(.30,.91),(.31,.99),(.36,1),(.38,.99),(.39,.961),(.407,.95),(.43,.97),(.49,.94),(.55,.997),(.61,1.012),(.66,1),(.71,1.017),(.83,1.04),(.94,1.05),(1.02,1.02),(1.1,.95),(1.18,.79),(1.23,.58),(1.27,.28),(1.28,.01)]],shirt)
        for v in sleeve.data.vertices:
            x,y,z=v.co
            t=z/joint.length
            from math import atan2
            a=atan2(x,y)
            d=(.025*sin(7*a+t*3)+.023*sin(11*a-t*3)+.036*sin(t*34+a*3)*exp(-((t-.51)/.18)**2))
            v.co.x*=1+d
            v.co.y*=1+d
            v.co.z+=.003*sin(a*3+1)
        sleeve.location=elbow
        sleeve.rotation_euler=joint.to_track_quat('Z','Y').to_euler()
        arm=node(name+('Reach' if s==-1 else 'Rest'),actor,elbow)
        wrist=(s*-.126,-.278,.064 if s<0 else .024)
        elbow_mesh(geo,grid,actor,arm.name,skin,elbow,joint,wrist,r)
        if s>0:
            band=form(arm,'Watch strap',[(t,r*d,r*d,0) for t,d in [(.256,.38),(.257,.484),(.277,.469),(.278,.34)]],dark)
            band.rotation_euler=Vector(wrist).to_track_quat('Z','Y').to_euler()
            ell(arm,Vector(wrist)*.868+Vector((0,0,r*.42)),(.025,.025,.009),brass)
            ell(arm,Vector(wrist)*.868+Vector((0,0,r*.47)),(.021,.021,.007),dark)
        hand=node('Palm',arm,wrist)
        palm=form(hand,'Metacarpals',[(d,w,r,0) for d,w,r in [(-.019,.025,.021),(0,.036,.03),(.027,.043,.032),(.061,.049,.028),(.085,.045,.023),(.1,.031,.013),(.103,.001,.001)]],skin)
        palm.rotation_euler.x=pi/2
        nail=mat(name+' fingertips','c67858' if male else 'd38d72')
        gripping=s<0 and not male
        for j in range(4):
            x=(j-1.5)*.021
            if gripping:
                segment(hand,(-.031,-.072,x),(-.026,-.126,x),.013,skin)
                segment(hand,(-.026,-.126,x),(.024,-.128,x),.013,skin)
                ell(hand,(.019,-.139,x),(.01,.003,.006),nail)
            else:
                tip=-.161+.012*abs(j-1.3)
                segment(hand,(x,-.079,.001),(x,-.122,-.003),.013,skin)
                segment(hand,(x,-.119,-.003),(x,tip,-.021),.0118,skin)
                ell(hand,(x,tip+.005,-.011),(.007,.011,.003),nail).rotation_euler.x=.49
        segment(hand,(-s*.041,-.028,.002),(-s*.056,-.091,.021),.017,skin)

b.context.preferences.filepaths.save_version=0
out=Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(parents=True,exist_ok=True)
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(out/'Staff.blend'))
b.ops.export_scene.gltf(filepath=str(root/'game'/'assets'/'Staff.glb'),export_format='GLB',export_yup=True,export_image_format='JPEG',export_jpeg_quality=96)
