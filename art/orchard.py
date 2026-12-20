"""Generate the produce department's six-panel overhead sign with Blender Cycles."""
import bpy as b, math, sys, random
from mathutils import Vector
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine="CYCLES"
sc.cycles.samples=256 if "large" in sys.argv else 96
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.render.resolution_x=2304
sc.render.resolution_y=384
sc.render.resolution_percentage=200 if "large" in sys.argv else 100
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=93
sc.render.filepath=sys.argv[sys.argv.index('--')+1]
if 'draft' in sys.argv:
    sc.cycles.samples=4
    sc.render.resolution_percentage=45
elif 'gpu' in sys.argv:
    cp=b.context.preferences.addons['cycles'].preferences
    for engine in ('OPTIX','CUDA'):
        cp.compute_device_type=engine
        cp.get_devices()
        if any(d.type==engine for d in cp.devices):break
    else: raise RuntimeError('No NVIDIA Cycles device')
    for d in cp.devices:
        d.use=d.type==engine
        if d.use: print('CYCLES DEVICE',engine,d.name,flush=True)
    sc.cycles.device='GPU'
def mat(col,rough=.41):
    m=b.data.materials.new(str(col));m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*col,1)
    shader.inputs['Roughness'].default_value=rough
    return m
def skin(a,c,citrus):
    m=mat(c)
    tree=m.node_tree;new=tree.nodes.new;link=tree.links.new
    shader=tree.nodes.get('Principled BSDF')
    v=new("ShaderNodeTexCoord")
    def noise(scale,factor):
        n=new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=4
        mul=new("ShaderNodeVectorMath");mul.operation='MULTIPLY'
        mul.inputs[1].default_value=(1,1,factor)
        link(v.outputs['Generated'],mul.inputs[0]);link(mul.outputs[0],n.inputs[0])
        return n.outputs[0]
    r=new('ShaderNodeValToRGB')
    for e,col,pos in zip(r.color_ramp.elements,(a,c),(.35,.68)):
        e.position=pos;e.color=(*col,1)
    link(noise(13 if not citrus else 6,.2 if not citrus else 1),r.inputs[0])
    speck=noise(134,1)
    bump=new('ShaderNodeBump');bump.inputs['Strength'].default_value=.31 if citrus else .12
    bump.inputs['Distance'].default_value=.024
    link(speck,bump.inputs['Height']);link(bump.outputs[0],shader.inputs['Normal'])
    dots=new('ShaderNodeMath');dots.operation='GREATER_THAN';dots.inputs[1].default_value=.665
    link(speck,dots.inputs[0])
    mix=new('ShaderNodeMixRGB');link(dots.outputs[0],mix.inputs[0]);link(r.outputs[0],mix.inputs[1])
    mix.inputs[2].default_value=(1,.76,.32,1);link(mix.outputs[0],shader.inputs['Base Color'])
    return m
def mesh(name,verts,faces,m):
    geo=b.data.meshes.new(name);geo.from_pydata(verts,[],faces)
    o=b.data.objects.new(name,geo);sc.collection.objects.link(o);geo.materials.append(m)
    for p in geo.polygons:p.use_smooth=True
    return o
def rod(a,z,w,m):
    p=Vector(a);q=Vector(z)
    b.ops.mesh.primitive_cylinder_add(vertices=16,radius=w,depth=(q-p).length,location=(q+p)*.5)
    o=b.context.object;o.rotation_euler=(q-p).to_track_quat('Z','Y').to_euler()
    o.data.materials.append(m)
stem=mat((.098,.041,.013));leaf=mat((.041,.201,.018))
pairs=[((.14,.28,.006),(.49,.69,.018)),((.37,.003,.008),(.96,.095,.044)),((.75,.39,.002),(1,.81,.04)),((.84,.39,.002),(1,.68,.007)),((.64,.06,.003),(1,.32,.001)),((.21,.32,.025),(.63,.67,.051))]
for j,(a,c) in enumerate(pairs):
    x=(j-2.5)*2
    pts=[];faces=[];n=120
    for i in range(81):
        t=pi*i/80;h=cos(t);w=sin(t)
        for k in range(n):
            angle=k*2*pi/n
            r=.704*w*(1+.017*cos(5*angle))
            z=h*.654
            if j<3:
                r*=1+.117*h
                z-=.173*math.exp(-w*w*16)*h
            elif j==3:
                z*=1.17+.115*h**10;r*=.84
            elif j==5:
                r*=.83-.28*h-.094*cos(t*3);z*=1.13
            pts.append((r*cos(angle),r*sin(angle),z))
            if i:
                u=(i-1)*n+k;v=(i-1)*n+(k+1)%n;faces.append((u,u+n,v+n,v))
    o=mesh("Orchard",pts,faces,skin(a,c,j in [3,4]))
    o.location=(x,0,0);o.rotation_euler[1]=[.13,-.11,.1,1.14,-.12,-.2][j]
    if j==3:continue
    z=.63 if j==5 else .46
    p=Vector((x,0,0))+o.rotation_euler.to_matrix()@Vector((0,0,z))
    q=p+Vector((.075,-.02,.29))
    rod(p,q,.021,stem)
    pts=[];faces=[]
    for i in range(21):
        u=i/20
        for k in range(3):pts.append(q+Vector((-.5*u,-.08*(k-1)*sin(u*pi),-.04+.119*sin(u*pi)+.078*(k-1)*sin(u*pi)+.03*(k==1))))
        if i:
            for k in range(2):
                v=(i-1)*3+k;faces.append((v,v+1,v+4,v+3))
    mesh("Leaf",pts,faces,leaf)
b.ops.mesh.primitive_plane_add(size=40,location=(0,1.05,0),rotation=(pi/2,0,0))
b.context.object.data.materials.append(mat((.009,.042,.024)))
def point(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-18,2.4))
cam=sc.camera=b.context.object;point(cam);cam.data.type='ORTHO';cam.data.ortho_scale=12
for pos,w,size in [((-4,-5,6),920,5),((4,-3,4),720,5),((0,-2,-4),280,6)]:
    b.ops.object.light_add(type='AREA',location=pos)
    l=b.context.object;l.data.energy=w;l.data.size=size;point(l)
sc.view_settings.view_transform="AgX"
sc.view_settings.look="AgX - Medium High Contrast"
b.ops.render.render(write_still=True)
