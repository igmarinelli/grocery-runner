"""Generate the editable bakery material study in Blender 5.2 LTS."""
import bpy as b, math, random, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, noise
random.seed(8)
R=random.uniform
out=os.path.abspath(sys.argv[sys.argv.index('--')+1])
os.makedirs(out,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=40
sc.cycles.max_bounces=5
sc.cycles.use_denoising=True
sc.render.resolution_x=1440
sc.render.resolution_y=810
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=b.data.worlds.new('Morning')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.51,.64,.78,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.31
def color(h):
 return tuple((int(h[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
def material(name,hexes,scale=8,grain=0,stretch=None,metal=0):
 m=b.data.materials.new(name);m.diffuse_color=color(hexes[0]);m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new;s=n.get('Principled BSDF')
 s.inputs['Base Color'].default_value=m.diffuse_color;s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=.51 if not metal else .25
 tex=n.new('ShaderNodeTexCoord');vec=tex.outputs['Object']
 if stretch:
  v=n.new('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=stretch;link(vec,v.inputs[0]);vec=v.outputs[0]
 def pattern(k):
  t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=k;t.inputs['Detail'].default_value=5;t.inputs['Roughness'].default_value=.71;link(vec,t.inputs['Vector']);return t.outputs[0]
 if len(hexes)>1:
  ramp=n.new('ShaderNodeValToRGB');els=ramp.color_ramp.elements;els.remove(els[1])
  for i,h in enumerate(hexes):
   x=.25+i*.5/(len(hexes)-1);e=els[0] if not i else els.new(x);e.position=x;e.color=color(h)
  link(pattern(scale),ramp.inputs[0]);link(ramp.outputs[0],s.inputs['Base Color'])
  if 'crust' in name:
   mask=n.new('ShaderNodeMath');mask.operation='MULTIPLY_ADD'
   link(pattern(43),mask.inputs[0]);mask.inputs[1].default_value=.57;mask.inputs[2].default_value=.0
   small=n.new('ShaderNodeMath');small.operation='MULTIPLY_ADD';link(pattern(580),small.inputs[0]);small.inputs[1].default_value=.43;link(mask.outputs[0],small.inputs[2])
   dust=n.new('ShaderNodeValToRGB');edges=dust.color_ramp.elements;edges[0].position=.52 if 'Levain' in name else .565;edges[1].position=edges[0].position+.072
   link(small.outputs[0],dust.inputs[0])
   mixed=n.new('ShaderNodeMixRGB');link(dust.outputs[0],mixed.inputs[0]);link(ramp.outputs[0],mixed.inputs[1]);mixed.inputs[2].default_value=color('f9e3c2');link(mixed.outputs[0],s.inputs['Base Color'])
 if grain:
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.48;bump.inputs['Distance'].default_value=grain;link(pattern(220),bump.inputs['Height']);link(bump.outputs[0],s.inputs['Normal'])
 return m
def obj(name,data,loc,mat):
 ob=b.data.objects.new(name,data);sc.collection.objects.link(ob);ob.location=loc
 if mat:data.materials.append(mat)
 return ob
def block(loc,dim,mat,rounding=.005):
 b.ops.mesh.primitive_cube_add(size=1,location=loc);ob=b.context.object;ob.name=mat.name;ob.dimensions=dim;b.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.data.materials.append(mat)
 if rounding:
  k=ob.modifiers.new('Soft edge','BEVEL');k.width=rounding;k.segments=3
 return ob
def line(points,mat,r,loop=False):
 d=b.data.curves.new('Weave','CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=2;sp=d.splines.new('POLY');sp.points.add(len(points)-1)
 for v,p in zip(sp.points,points):v.co=(*p,1)
 sp.use_cyclic_u=loop;return obj(mat.name,d,(0,0,0),mat)
def label(words,loc,size,mat,font=''):
 d=b.data.curves.new(words,'FONT');d.body=words;d.align_x='CENTER';d.align_y='CENTER';d.size=size;d.extrude=.0006;d.bevel_depth=.00019
 if os.path.exists(font):d.font=b.data.fonts.load(font)
 o=obj(words,d,loc,mat);o.rotation_euler.x=pi/2;return o
serif='/System/Library/Fonts/Supplemental/Georgia.ttf'
italic='/System/Library/Fonts/Supplemental/Georgia Italic.ttf'
pine=material('Market green',['0b2924','174c3e'],3,.0003)
board=material('Chalk slate',['12201f','2a3030'],22,.0007)
gold=material('Brass',['dfab66'],metal=.75)
ivory=material('Ivory',['fff2cc'])
wood=material('Oak',['46240f','97522b','c2874d','e7bf8e'],3,.001,(1,36,26))
wicker=[material('Willow',['783915',c],13,.0009) for c in ['c78a4c','f8ce81','f1b772']]
crust=[material('Italian crust',['743105','b95a11','dc8a28','edb553','ffe4a0'],19,.0037),material('Levain crust',['371203','662300','903b0e','b85c17','f3ac50'],26,.004)]
split=material('Open crumb',['7e3512','c78332','fcce7b','fff1c1'],55,.005)
flour=material('Dusting',['ba7f4e','f4ddb3','fff5e0'],80,.0013)
rim=material('Caramelized edge',['401704','a95012'],30,.003)
def loaf(loc,dark,rot):
 # Ellipsoid with a flat base, irregular scoring grooves, and floured ridges.
 nx,ny=192,96
 verts=[];faces=[];slots=[]
 a,h,r=(.135,.121,.121) if dark else (.071,.083,.231)
 j=R(0,20)
 for k in range(ny+1):
  lat=-pi/2+pi*k/ny
  for i in range(nx):
   u=i*2*pi/nx;x=cos(lat)*cos(u);y=cos(lat)*sin(u);z=sin(lat)
   v=Vector((x*a*26+j,y*r*26,z*h*26));p=noise.noise(v);q=noise.noise(v*5);w=noise.noise(v*12)
   if dark:
    edge=min(abs(x*.88+y*.46-.23),abs(x*.88+y*.46+.29),abs(y*.88-x*.46-.24),abs(y*.88-x*.46+.26))
   else:edge=min(abs(y-.27*x-ii) for ii in [-.62,-.22,.18,.58])*1.63
   edge+=.026*p+.023*q
   height=min(1,max(0,(z-.36)*4))
   cut=height*(.123*exp(-((edge/.072)**2))-.041*exp(-(((edge-.11)/.032)**2)))
   amp=1+.027*p+.015*q+.009*w-cut
   f=1 if dark else 1+.17*y*y
   verts.append((a*x*amp*f,r*y*amp,h*max(-.6,z*amp)))
   band=(sin(z*84+p*2)*.13 if dark else .03)
   dust=p*.52+q*.5+band+w*.41
   slots.append(1 if height>.25 and edge<.069 else 3 if height>.4 and .07<edge<.10 else 0)
 for k in range(ny):
  for i in range(nx):
   u=k*nx+i;v=k*nx+(i+1)%nx;faces.append((u,v,v+nx,u+nx))
 d=b.data.meshes.new('Loaf');d.from_pydata(verts,[],faces);ob=obj('Sourdough' if dark else 'Italian',d,loc,crust[dark])
 for m in [split,flour,rim]:d.materials.append(m)
 for poly,slot in zip(d.polygons,slots):poly.material_index=slot;poly.use_smooth=True
 ob.rotation_euler=rot;return ob
def tray(x):
 block((x,.065,.044),(.652,.61,.038),wood)
 def xy(t,offset,z):
  return (x+(.341+offset)*math.copysign(abs(cos(t))**.35,cos(t)),.055+(.308+offset)*math.copysign(abs(sin(t))**.35,sin(t)),z)
 for i in range(10):
  line([xy(t,.002*i+.003*cos(t*38+i*pi),.048+.009*i) for t in (j*pi/200 for j in range(400))],random.choice(wicker),.005,True)
 for j in range(76):
  line([xy(j*pi/38,.002*i-.003*cos(j*pi+i*pi),.048+.009*i) for i in range(11)],wicker[1],.004)
 for j in range(2):
  line([xy(t,.019+.0035*cos(t*99+j*pi),.139+.0035*sin(t*99+j*pi)) for t in (i*pi/500 for i in range(1000))],wicker[1+j],.0048,True)
for x in [-.39,.39]:
 tray(x)
 block((x,-.304,.083),(.336,.026,.153),wood,.012)
 block((x,-.319,.083),(.317,.01,.134),board,.006)
 label('Italian' if x<0 else 'Sourdough',(x,-.325,.101),.049,ivory,italic)
 label('$4.49   /   LOAF' if x<0 else '$6.99   /   LOAF',(x,-.325,.049),.0165,ivory)
for i in range(4):loaf((-.635+.16*i,.057,.193),0,(.405,R(-.1,.1),-.055))
for i in range(3):loaf((-.551+.161*i,.124,.314),0,(.58,.11,R(-.1,.1)))
for i in range(2):
 for j in range(2):loaf((.222+i*.321,-.074+j*.281,.17+j*.032),1,(.39,R(-.23,.23),R(-.68,.7)))
loaf((.399,.077,.374),1,(.78,-.19,-.18))
for j in range(4):block((0,-.331+j*.29,-.042),(5,.289,.084),wood,.004)
block((0,-.38,-.228),(4.5,.12,.29),pine)
block((0,-.452,-.123),(4.5,.018,.012),gold)
block((0,2.1,1.3),(7,.22,4),pine)
for j in range(6):
 z=-.34+j*.34
 block((0,1.65,z),(6,.58,.057),wood)
 for i in range(24):
  x=(i-12)*.215
  if j%2==0:
   for rad,height,v,mat in [(.084,.183,.124,random.choice([pine,wood,wicker[0]])),(.086,.08,.118,ivory),(.077,.024,.223,gold)]:
    b.ops.mesh.primitive_cylinder_add(vertices=24,radius=rad,depth=height,location=(x,1.63,z+v));b.context.object.data.materials.append(mat)
   block((x,1.542,z+.115),(.066,.008,.025),pine)
  else:
   block((x,1.63,z+.159),(.177,.19,R(.212,.251)),random.choice([wicker[1],pine,wood]))
   block((x,1.533,z+.168),(.123,.007,.103),ivory)
   block((x,1.527,z+.176),(.093,.007,.016),pine)
block((0,1.03,.633),(1.57,.108,.397),wood,.028)
block((0,.963,.633),(1.531,.052,.356),pine,.022)
label('HOLY FOODS',(0,.929,.681),.146,ivory,serif)
label('B A K E R Y     /     L I N C O L N   P A R K',(0,.928,.535),.036,gold)
for x in [-.604,.604]:
 block((x,1.03,1.51),(.011,.013,1.61),gold)
for x in [-1.03,1.03,-1.59,1.59]:
 block((x,.748,1.417),(.012,.012,1.761),board)
 b.ops.mesh.primitive_cone_add(vertices=64,radius1=.207,radius2=.095,depth=.17,location=(x,.748,.746));b.context.object.data.materials.append(gold)
 b.ops.mesh.primitive_uv_sphere_add(radius=.063,location=(x,.74,.651));bulb=b.context.object
 m=material('Filament',['fff2d5']);s=m.node_tree.nodes.get('Principled BSDF');s.inputs['Emission Color'].default_value=(1,.55,.19,1);s.inputs['Emission Strength'].default_value=8;bulb.data.materials.append(m)
def light(loc,target,power,size,tint):
 d=b.data.lights.new('Softbox','AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=tint
 o=obj('Light',d,loc,None);o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
light((-1.4,-.78,1.91),(0,0,.1),124,1.05,(1,.79,.57))
light((1.11,.675,1.37),(.32,0,.1),90,.7,(1,.75,.45))
light((.47,-1.22,1.51),(0,.2,.3),37,1.7,(.75,.87,1))
d=b.data.cameras.new('Bread decision');o=obj('Camera',d,(0,-1.78,.687),None);sc.camera=o
o.rotation_euler=(Vector((0,.11,.343))-o.location).to_track_quat('-Z','Y').to_euler();d.lens=36
d.dof.use_dof=True;d.dof.focus_distance=1.78;d.dof.aperture_fstop=3.0
for font in list(b.data.fonts):
 if font.filepath and font.filepath.startswith('/System/'):
  for ob in list(sc.objects):
   if ob.type=='FONT' and ob.data.font==font:
    b.context.view_layer.objects.active=ob
    b.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    b.ops.object.convert(target='MESH')
sc.render.filepath='//Bakery.png'
b.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Bakery.blend'),compress=True)
b.ops.render.render(write_still=True)
