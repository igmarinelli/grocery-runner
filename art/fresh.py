"""Generate Fresh.jpg with Blender Cycles. Use -- /path/Fresh.jpg [gpu|metal|draft]."""
import bpy as b
from math import sin, cos, pi, exp
from mathutils import Vector
from random import Random
import sys
rng=Random(81)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine="CYCLES"
sc.cycles.samples=256
sc.cycles.max_bounces=10
sc.cycles.transmission_bounces=8
sc.cycles.use_denoising=True
sc.render.resolution_x=4608
sc.render.resolution_y=1024
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=93
sc.render.filepath=sys.argv[sys.argv.index('--')+1]
if 'draft' in sys.argv:
    sc.cycles.samples=6
    sc.render.resolution_percentage=29
elif 'gpu' in sys.argv or 'metal' in sys.argv:
    cp=b.context.preferences.addons['cycles'].preferences
    for engine in (('METAL',) if 'metal' in sys.argv else ('OPTIX','CUDA')):
        cp.compute_device_type=engine
        cp.get_devices()
        if any(d.type==engine for d in cp.devices):break
    else: raise RuntimeError('No compatible Cycles device')
    for d in cp.devices:
        d.use=d.type==engine
        if d.use: print('CYCLES DEVICE',engine,d.name,flush=True)
    sc.cycles.device='GPU'

def mat(col,rough=.44,second=None,s=14,grain=.08):
    m=b.data.materials.new(str(col));m.use_nodes=True
    t=m.node_tree;link=t.links.new;new=t.nodes.new
    shader=t.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*col,1)
    shader.inputs['Roughness'].default_value=rough
    if second:
        def noise(scale):
            n=new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale
            n.inputs['Detail'].default_value=5
            return n.outputs[0]
        r=new('ShaderNodeValToRGB')
        for e,c,u in zip(r.color_ramp.elements,[col,second],[.32,.68]):
            e.position=u;e.color=(*c,1)
        link(noise(s),r.inputs[0]);link(r.outputs[0],shader.inputs['Base Color'])
        h=new('ShaderNodeBump');h.inputs['Strength'].default_value=grain;h.inputs['Distance'].default_value=.021
        link(noise(115),h.inputs['Height']);link(h.outputs[0],shader.inputs['Normal'])
    return m

def mesh(name,verts,faces,m,pos=(0,0,0),rot=(0,0,0)):
    geo=b.data.meshes.new(name);geo.from_pydata(verts,[],faces)
    o=b.data.objects.new(name,geo);sc.collection.objects.link(o);geo.materials.append(m)
    for p in geo.polygons:p.use_smooth=True
    o.location=pos;o.rotation_euler=rot
    return o

def lathe(name,rings,m,pos=(0,0,0),rot=(0,0,0),n=72):
    v=[];f=[]
    for j,(r,h) in enumerate(rings):
        for i in range(n):
            t=2*pi*i/n;v.append((r*cos(t),r*sin(t),h))
            if j:
                a=(j-1)*n+i;k=(j-1)*n+(i+1)%n
                f.append((a,k,k+n,a+n))
    return mesh(name,v,f,m,pos,rot)

def oval(pos,size,m,rot=(0,0,0),n=14):
    o=lathe('Round',[(sin(i*pi/n),-cos(i*pi/n)) for i in range(n+1)],m,pos,rot,n*2)
    o.scale=size
    return o
def slab(pos,w,h,d,m,bevel=.04,rot=0):
    b.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=b.context.object;o.dimensions=(w,h,d)
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler.z=rot
    o.data.materials.append(m)
    md=o.modifiers.new('Round','BEVEL');md.width=bevel;md.segments=4
    o.modifiers.new('Smooth','WEIGHTED_NORMAL')

# Aged green counter and folded indigo napkin.
wood=mat((.005,.023,.014),.61,(.026,.091,.052),36,.32)
linen=mat((.014,.042,.08),.81,(.047,.106,.205),48,.51)
clay=mat((.85,.803,.7),.25)
metal=mat((.66,.47,.23),.25)
metal.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.82
slab((0,0,-.15),23,18,.3,wood)
slab((2.31,.73,.027),3.02,5,.054,linen,.026,-.32)
for i in [-1,1]:
    for j in [0,.056]:
        x=i*(1.32-j)
        slab((2.31+x*cos(.32),.73-x*sin(.32),.055),.021,5,.006,clay,.003,-.32)

# Pulp egg carrier with individually shaded speckled shells.
pulp=mat((.13,.109,.081),.85,(.41,.379,.265),33,.61)
eggs=[mat(c,.51,tuple(v*.69 for v in c),20,.12) for c in [(1,.837,.636),(.858,.483,.213),(.706,.327,.15),(.988,.95,.793)]]
ang=-.059
def carton(x,y,z):
    return (-3.82+x*cos(ang)-y*sin(ang),.378+x*sin(ang)+y*cos(ang),z)
slab(carton(0,0,.158),3.46,1.76,.31,pulp,.15,ang)
for k in [-1,1]:
    slab(carton(0,k*.847,.335),3.47,.108,.191,pulp,.037,ang)
    slab(carton(k*1.689,0,.335),.109,1.67,.191,pulp,.038,ang)
for i in range(3):
    for row in (-1,0,1):
        lathe('Cup',[(.213,0),(.134,.138),(.102,.215),(.066,.284),(.016,.289),(0,.275)],pulp,carton((i-1)*.843,row*.726,.32),n=9)
for j in range(8):
    rings=[]
    for i in range(49):
        a=pi*i/48
        rings.append((.375*sin(a)*(1+.12*cos(a)),-.503*cos(a)))
    lathe('Nest',[(.26,.146),(.382,.332),(.423,.425),(.408,.451),(.377,.423),(.33,.36),(.24,.194)],pulp,carton((j%4-1.5)*.84,((j//4)*2-1)*.427,.108),n=20)
    lathe('Egg',rings,eggs[[1,3,2,0,3,2,0,1][j]],carton((j%4-1.5)*.84,((j//4)*2-1)*.427,.775),(.09,rng.uniform(-.27,.27),0))
lathe('Egg',rings,eggs[1],(-3.13,-.94,.39),(.05,1.51,.21))

# Thick glass bottle and a low milk tumbler, visible meniscus and rim.
glass=mat((.972,.995,1),.082)
glass.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value=1
tree=glass.node_tree
smooth=tree.nodes.new('ShaderNodeBsdfTransparent')
mix=tree.nodes.new('ShaderNodeMixShader')
mix.inputs[0].default_value=.48
tree.links.new(tree.nodes.get('Principled BSDF').outputs[0],mix.inputs[1])
tree.links.new(smooth.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],tree.nodes.get('Material Output').inputs[0])
milk=mat((1,.935,.792),.28)
cap=mat((.596,.034,.011),.36)
for bottle,x,y in [(True,-1.085,-.23),(False,.116,-.249)]:
    profile=[(.492,.09),(.51,.168),(.51,1.24),(.502,1.341),(.462,1.46),(.311,1.7),(.29,1.78),(.29,1.941)] if bottle else [(.416,.096),(.443,.137),(.472,.982)]
    rings=[(0,0),(.369,0),(.404,.024)]+profile+[(r-.027,h) for r,h in reversed(profile)]+[(0,.09)]
    lathe("Glass",rings,glass,(x,y,0))
    fill=[(0,.092)]+[(r-.029,h) for r,h in profile[:-1]]+([(.26,1.894),(0,1.89)] if bottle else [(.436,.824),(.427,.813),(0,.813)])
    lathe("Milk",fill,milk,(x,y,0))
    if bottle:
        lathe("Seal",[(.29,1.909),(.329,1.911),(.329,2.01),(.32,2.024),(0,2.028)],cap,(x,y,0))
        for i in range(57):
            a=2*pi*i/57
            oval((x+.331*cos(a),y+.331*sin(a),1.959),(.006,.006,.047),cap,n=5)
        lathe("Lip",[(.29,1.81),(.306,1.827),(.306,1.86),(.29,1.87)],glass,(x,y,0))

# Cultured yogurt, rippled surface and granola crescent.
cx,cy=2.12,.233
ceramic=mat((.035,.172,.181),.24,(.064,.311,.304),12,.085)
lathe('Bowl',[(0,0),(.56,0),(.576,.087),(.734,.158),(.87,.285),(1.04,.561),(1.091,.764),(1.086,.808),(1.056,.822),(1.026,.802),(.997,.695),(.89,.46),(0,.18)],ceramic,(cx,cy,.057))
lathe("Piping",[(1.092,.761),(1.09,.791)],clay,(cx,cy,.057))
lathe("Yogurt",[(0,.416),(.99,.647)]+[(1-i*.00625,.799+sin(i*.122)*.019+.013*cos(i*.21)) for i in range(161)],milk,(cx,cy,0))
gran=[mat(c,.55) for c in [(.79,.358,.082),(.99,.674,.293),(.51,.218,.048)]]
for k in range(215):
    a=rng.uniform(-1.85,.82);r=rng.uniform(.56,.94)
    oval((cx+r*cos(a),cy+r*sin(a),.812+rng.random()*.091),(.052,.09,.029),rng.choice(gran),(rng.random(),rng.random(),k*1.9),6)
blue=mat((.006,.011,.036),.46,(.066,.093,.231),4,.107)
red=mat((.672,.006,.012),.405,(1,.044,.058),3,.14)
green=mat((.024,.131,.006),.44,(.18,.49,.032),8,.129)
def berry(x,y,z):
    p=(x,y,z);rot=(rng.uniform(-.22,.96),rng.uniform(-1,1),0)
    lathe("Blueberry",[(.119*sin(i*pi/20),-.109*cos(i*pi/20)) for i in range(17)]+[(.047,.107),(.043,.124),(.033,.122),(.031,.088),(0,.091)],blue,p,rot,24)
def raspberry(x,y,z):
    for j in range(5):
        n=11-j
        for i in range(n):
            a=2*pi*(i+.411*j)/n;r=.093-.004*j*j
            oval((x+r*cos(a),y+r*sin(a),z+j*.045),(.043,.046,.048),red,n=7)
def sprig(x,y,z):
    for j in range(5):
        a=j*2.39
        oval((x+.14*cos(a),y+.14*sin(a),z+j*.014),(.181,.082,.021),green,(.08,-.24,a))
for p in [(1.58,.44,.856),(1.905,.28,.87),(1.8,.687,.88),(3.673,-.17,.145),(4.084,-.44,.079),(-1.903,-.521,.062)]:
    raspberry(*p)
for p in [(2.22,.465,.916),(2.14,.86,.906),(1.65,.123,.913),(1.774,-.1,.917),(2.026,.035,.914),(3.34,.062,.17),(3.921,-.087,.112),(4.35,-.118,.11),(4.19,-.804,.114),(-2.154,-.74,.116),(-1.87,-.87,.112)]:
    berry(*p)
sprig(1.48,.803,.957);sprig(3.616,-.693,.098);sprig(-1.711,-.309,.065)
spoon=lathe("Spoon",[(0,0),(.12,.012),(.181,.042),(.21,.081),(.217,.117),(.208,.118),(.196,.081),(.169,.05),(.111,.022),(0,.014)],metal,(4.12,.892,.005),(0,0,-.52))
spoon.scale.y=1.44
slab((4.658,1.954,.134),.113,1.992,.066,metal,.03,-.52)
def point(o):o.rotation_euler=(Vector((0,.06,.63))-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-15,14.4))
cam=sc.camera=b.context.object;point(cam);cam.data.type='ORTHO';cam.data.ortho_scale=10.11
for pos,w,size in [((-3.9,3.8,6.1),1040,4.6),((3,-3,4),380,5),((-5,-3,2.5),166,3.1)]:
    b.ops.object.light_add(type='AREA',location=pos)
    l=b.context.object;l.data.energy=w;l.data.size=size;point(l)
sc.view_settings.view_transform="AgX"
sc.view_settings.look="AgX - Medium High Contrast"
b.ops.render.render(write_still=True)
