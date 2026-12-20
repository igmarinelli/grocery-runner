"""Model the menu character, baking the supplied design sheet to vertex colors."""
import bpy as b
from math import pi,cos,sin,exp,sqrt
from mathutils import Vector
from pathlib import Path
import numpy as np
import sys,math
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
ref=b.data.images.load(str(root/'private'/'references'/'husband.jpeg'))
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
fabric=mat('Flight jacket','908e6c')
rib=mat('Rib knit','65614e')
seam=mat('Edge piping','b1a77e')
shirt=mat('Oxford','98c0e8')
shirt.use_backface_culling=False
navy=mat('Denim','232e42')
shoe=mat('Leather','eee9dc')
sole=mat('Rubber','c9bfaf')
dark=mat('Dark trim','201d1c')
silver=mat('Zipper','bab9a6',.3,.44)
skin=mat('Skin','ecaa82')
skin2=mat('Flush','d68061')
hair=mat('Espresso','41271f')
hair2=mat('Chestnut','563529')
hair3=mat('Highlights','745043')
hair4=mat('Lowlight','261914')
pine=mat('Basket','007650')
green=mat('Molded rim','15995e')
gold=mat('Handle','ffb435',.31,.45)
case=mat('Metal case','323e43',.34,.53)
glass=mat('Camera glass','0b171b',.15,.42)
lens=mat('Glass glint','5089ac',.18,.27)
screen=mat('Display','a5ecc5')
paint=mat('Baked albedo','ffffff')
paint.use_nodes=True
vc=paint.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color'
paint.node_tree.links.new(vc.outputs[0],paint.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
runner=obj('Runner')
body=pivot('Breath',runner,(0,0,1.016))
head=pivot('Glance',body,(0,-.013,1.48))
arm=pivot('Read',body,(.245,-.065,1.069))
wrist=pivot('Grip',body,(-.318,-.21,.978))
bag=pivot('Swing',wrist,(-.32,-.221,.954))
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
def box(g,loc,dims,m,bev=0,rot=(0,0,0)):
    b.ops.mesh.primitive_cube_add(size=1)
    o=b.context.object;o.name=m.name;o.dimensions=dims
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.parent=g;o.location=local(g,loc);o.rotation_euler=rot;o.data.materials.append(m)
    if bev:
        md=o.modifiers.new('Rounded','BEVEL');md.width=bev;md.segments=3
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
def tube(g,path,m,sub=1,n=18):
    v=[];f=[];cols=[]
    sleeve=m==fabric
    if sleeve:
        # Project the reference sleeve along each arm's bent centreline.
        n=34
        first,last=((691,829) if g==arm else ((500,830) if path[0][0]<0 else (500,698)))
        outline=[(500,464,8),(543,466,23),(625,482,29),(699,495,31),(780,501,30),(829,502,26)]
        curve=np.array(path)
        # Interpolate for fine textile folds before the final subdivision.
        path=[tuple((1-t)*a+t*c) for a,c in zip(curve,curve[1:]) for t in (0,.25,.5,.75)]+[path[-1]]
        for _ in range(8):
            path=[path[0]]+[tuple((np.array(u)+2*np.array(vv)+np.array(w))*.25)
              for u,vv,w in zip(path,path[1:],path[2:])]+[path[-1]]
        sub=1
    for j,(x,y,z,r) in enumerate(path):
        axis=(Vector(path[min(j+1,len(path)-1)][:3])-Vector(path[max(0,j-1)][:3])).normalized()
        a=(Vector((1,0,0))-axis*axis.x).normalized() if sleeve else axis.cross(Vector((0,1,0))).normalized()
        if a.length<.05:a=axis.cross(Vector((0,0,1))).normalized()
        b1=axis.cross(a)
        for i in range(n):
            t=2*pi*i/n;offset=cos(t)*a+sin(t)*b1
            if sleeve:
                u=first+(last-first)*j/(len(path)-1)
                cx,width=(np.interp(u,[pt[0] for pt in outline],[pt[k] for pt in outline]) for k in (1,2))
                col=sample(cx+width*offset.x,u)
                cols.append(tuple(c*s for c,s in zip(col[:3],(.84,.94,.78)))+(1.,))
                r2=r+.0027*sin((u+offset.x*7)*.15)*gauss(0,u,0,708,1,79)
            else:r2=r
            v.append(Vector((x,y,z))+float(r2)*offset)
            if j:
                k=(j-1)*n+i;u=(j-1)*n+(i+1)%n;f.append((k,u,u+n,k+n))
    f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
    return geometry('Sleeve' if sleeve else m.name,v,f,paint if sleeve else m,g,colors=cols if sleeve else None,sub=sub)
# Face loops. X and Y in portrait pixels, depth in millimetres.
profile=[(113,6,6),(123,46,54),(145,73,78),(178,86,95),(205,88,103),(232,85,101),(260,82,102),(286,78,100),(309,74,96),(326,68,92),(340,57,87),(355,51,72),(364,49,60),(371,48,53),(378,48,51)]
def gauss(x,y,cx,cy,dx,dy):
    return exp(-((x-cx)/dx)**2-((y-cy)/dy)**2)
def face():
    v=[];f=[];cols=[];n=232
    for j in range(188):
        y=114+j*264/187
        w,depth=(float(np.interp(y,[p[0] for p in profile],[p[k] for p in profile])) for k in (1,2))
        for i in range(n):
            t=2*pi*i/n;ct=cos(t);x=w*sin(t);a=abs(x)
            h=depth*ct
            if ct>0:
                h+=24*gauss(a,y,0,282,17,14)+15*gauss(a,y,0,256,13,38)
                h+=7*gauss(a,y,15,286,9,7)+7*gauss(a,y,0,315,38,10)+11*gauss(a,y,0,344,30,18)
                h+=5*gauss(a,y,42,266,25,24)-4*gauss(a,y,38,237,17,17)+4*gauss(a,y,39,204,23,11)
            # Roll the jaw into the shadow on the upper throat.
            if y>330:
                h+=ct*(9*gauss(a,y,0,355,28,12)-7*gauss(a,y,0,375,20,11))
            c=sample(2057+x*.987,min(378,y))
            if ct<-.01:c=hair.diffuse_color if y<302 else skin.diffuse_color
            # Keep the samples just inside the original silhouette. The last
            # neck ring and the open Oxford collar use this same portrait.
            if y>=308 and ct>0:
                inner=np.interp(y,[308,323,334,343,348,378],[74,68,60,50,48,48])
                c=sample(2056+inner*sin(t),y)
            z=1.448+(367-y)*.00115+.012*(a/50)**2*gauss(0,y,0,355,1,17)
            v.append((x*.00115,-.015-h*.00111,z))
            cols.append(c)
            if j:
                u=(j-1)*n+i;k=(j-1)*n+(i+1)%n;f.append((u,u+n,k+n,k))
    return v,f,cols
for i in [-1,1]:
    sphere(head,(i*.102,-.019,1.593),(.026,.015,.042),skin,(0,i*.37,0))
    sphere(head,(i*.108,-.032,1.594),(.013,.005,.024),skin2,(0,i*.32,0))
    pipe(head,[(i*.099,-.041,1.567,.4),(i*.104,-.041,1.591),(i*.115,-.04,1.608,.4)],.004,skin)
# Sculpted swept quiff and sideburns with tapered ridges.
sphere(head,(0,.022,1.701),(.119,.112,.12),hair,n=36)
sphere(head,(0,.047,1.648),(.108,.083,.093),hair)
def lock(path,m,detail=True):
    pipe(head,path,1,m,9)
    if detail:
        for i in [-1,1]:
            pipe(head,[(x,y-r*.935,z+r*.29*i,r*.062) for x,y,z,r in path],1,hair3 if i==1 else hair4,9)
for i in [-1,1]:
    lock([(i*.061,-.056,1.752,.042),(i*.103,-.041,1.704,.027),(i*.103,-.029,1.654,.014),(i*.099,-.035,1.601,.002)],hair)
    lock([(i*.055,-.064,1.756,.038),(i*.10,-.058,1.73,.027),(i*.132,-.016,1.685,.001)],hair2)
    lock([(i*.036,-.076,1.757,.026),(i*.091,-.07,1.748,.03),(i*.139,-.043,1.747,.001)],hair)
lock([(-.058,-.078,1.739,.025),(-.081,-.095,1.767,.022),(-.124,-.082,1.754,.001)],hair2)
lock([(-.055,-.084,1.737,.024),(-.071,-.068,1.786,.014),(-.064,-.048,1.819,.001)],hair)
lock([(-.063,-.066,1.751,.029),(-.015,-.052,1.799,.031),(.043,-.021,1.836,.001)],hair2)
lock([(-.059,-.069,1.753,.031),(.016,-.075,1.79,.043),(.073,-.049,1.795,.022),(.102,-.022,1.832,.001)],hair)
lock([(-.066,-.088,1.746,.021),(-.014,-.102,1.766,.031),(.064,-.087,1.769,.036),(.114,-.065,1.782,.001)],hair2)
lock([(-.06,-.11,1.735,.015),(-.023,-.113,1.752,.019),(.035,-.109,1.744,.016),(.081,-.077,1.699,.001)],hair)
lock([(-.06,-.096,1.744,.017),(-.035,-.128,1.742,.017),(.03,-.138,1.698,.0006)],hair2)
# The stand collar, placket, hem, belt and seams follow the front elevation.
# Work in the sheet's pixel coordinates, translating into shaped loops in metres.
def garment():
    v,f,colors=face()
    measurements=[(398,42,40,.059),(408,47,45,.063),(420,54,52,.07),(429,65,66,.077),(440,83,81,.088),(459,109,110,.101),
        (481,111,113,.105),(502,140,151,.112),(522,137,156,.119),
        (570,123,136,.12),(655,118,123,.114),(720,118,122,.121),
        (786,118,124,.129),(801,112,118,.125),(809,109,117,.115),
        (835,108,115,.114),(841,103,114,.111)]
    n=232
    # Match the jaw to the first collar ring with one common edge loop.
    for j in range(311):
        y=398+j*442/310
        width,wx,depth=(float(np.interp(y,[p[0] for p in measurements],[p[k] for p in measurements])) for k in (1,2,3))
        edge=36+.000133*(y-524)**2
        for i in range(n):
            t=2*pi*i/n; ct=cos(t); x=width*sin(t); ax=abs(x)
            h=depth*ct
            if ct>0:
                h+=.009*exp(-((ax-edge-3)/5)**2)
                h-=.007*(1+math.tanh((edge-ax)/3))*.5
                h+=.0023*gauss(ax,y,edge+3,686,6,83)
                h+=.007*gauss(ax,y,46,480,16,26)
                h+=.005*gauss(ax,y,111,783,16,16)
                h+=.004*gauss(ax,y,101,716,5,42)
                h+=.003*sin((y+ax*.12)*.15)*gauss(ax,y,88,772,26,39)
                color=sample(335+x,y)
                if ax>edge+4:
                    color=tuple(c*s for c,s in zip(color[:3],(.91,1.02,.86)))+(1.,)
            else:
                color=rib.diffuse_color if y>806 or y<458 else fabric.diffuse_color
            if y>826 and ax>edge+9:color=rib.diffuse_color
            if y<538 and ct>0:
                # Continue from pixel 378 of the face through the throat,
                # stand collar and placket. Fade to the body only on fabric.
                py=379+(y-398)*.705
                radius=np.interp(py,[379,387,396,406,416,423,434,448,460,478],[49,60,74,96,124,134,122,107,94,58])
                px=radius*sin(t)
                if py>409:
                    # Keep the collar points in line with both zipper tapes.
                    center=wx*1.14*sin(t)
                    edge=min(1.,(py-409)/19)
                    px=(1-edge)*px+edge*max(-radius,min(radius,center))
                upper=sample(2056+px,py)
                fade=min(1.,max(0.,(y-505)/31)+max(0.,(ax-55)/30)*min(1.,max(0.,(y-465)/25)))
                fade=fade*fade*(3-2*fade)
                color=tuple((1-fade)*upper[i]+fade*color[i] for i in range(3))+(1.,)
            if y<478:
                mix=min(1.,max(0,(478-y)/56))
                h=h*(1-mix)+(.015+depth*ct)*mix
            # Monotone height through the throat so the skin never folds back
            # into the chin, even while the head is looking down at the phone.
            z=1.431-(y-398)*.00062 if y<500 else 1.451-(y-435)*.00128
            if y<500:
                h+=.004*gauss(ax,y,26,432,9,38)
            if y>760:
                h+=.012*ct*min(1,(y-760)/47)


            v.append((.0014*(wx+7*max(0,min(1,(y-760)/47)))*sin(t),-h,z))
            colors.append(color)
            u=(187+j)*n+i;k=(187+j)*n+(i+1)%n;f.append((u,u+n,k+n,k))
    # Round off the changes of slope at the throat, collar and shoulders.
    rings=np.array(v).reshape(-1,n,3)
    weights=np.exp(-(np.arange(-16,17)/7.5)**2)
    smooth=rings.copy()
    for j in range(176,300):
        smooth[j]=np.average(rings[j-16:j+17],axis=0,weights=weights)
    assert np.abs(smooth[:,:,0]).max()<.26
    shirt_mesh=geometry('Bomber',smooth.reshape(-1,3),f,paint,body,colors)
    # Narrow piping is sewn along the two open front edges.
    for sign in (-1,1):
        path=[]
        for j in range(263,465,5):
            row=smooth[j]
            px=.051+.01*(j-263)/202
            x,y,z=min((a for a in row if a[1]<0),key=lambda a:abs(a[0]-sign*px))
            path.append((x,y-.002,z))
        pipe(body,path,.0013,silver)
    # Thin metal zipper pull on the open lower right facing.
    box(body,(.076,-.131,.939),(.009,.004,.025),silver,.0018,(0,-.17,0))
    return shirt_mesh
bust=garment()
# Single, continuous waistband tapering into two trouser legs.
def jeans(i):
    profile=[(819,.962,.145,.102,0),(858,.898,.153,.104,0),(892,.85,.155,.106,0),(915,.818,.157,.102,.008),(945,.778,.158,.095,.019),(1045,.646,.173,.086,.029),(1147,.508,.187,.075,.05),(1235,.386,.198,.072,.062),(1310,.262,.204,.069,.074),(1360,.163,.208,.07,.08),(1383,.126,.21,.066,.081),(1401,.108,.216,.072,.076)]
    pts=[];f=[];colors=[]
    for j in range(108):
        y=819+j*580/107
        z,w,h,gap=(float(np.interp(y,[p[0] for p in profile],[p[k] for p in profile])) for k in range(1,5))
        side=float(np.interp(y,[819,900,1100,1380],[441,442,451,460]))
        inner=float(np.interp(y,[819,900,940,1100,1380],[335,335,342,360,374]))
        n=48
        for k in range(n):
            t=2*pi*k/n
            fac=.5+.5*sin(t)
            q=gap+(w-gap)*fac
            crotch=min(1,max(0,(y-870)/68))
            height=(1-crotch)*h*sqrt(max(0,1-(q/w)**2))+crotch*h*abs(cos(t))
            if cos(t)<0:height*=-1
            pts.append((i*q,-height,z))
            c=sample(inner+12+fac*(side-inner-25),min(max(y,919),1329))
            if max(c[:3])>.135:c=sample((side+inner)/2,min(max(y,919),1329))
            colors.append(c)
            if j:
                a=(j-1)*n+k;u=(j-1)*n+(k+1)%n
                face=(a,a+n,u+n,u);f.append(face if i==1 else face[::-1])
    geometry('Jeans',pts,f,paint,runner,colors)
for i in [-1,1]:
    jeans(i)
    # Low-top sneakers. Separate rubber sole, leather panels and laces.
    def sneaker(name,levels,material):
        v=[];f=[];n=40
        for j,(z,cy,width,depth) in enumerate(levels):
            for k in range(n):
                t=k*2*pi/n
                x=width*math.copysign(abs(sin(t))**.81,sin(t))
                y=cy-depth*math.copysign(abs(cos(t))**.81,cos(t))
                v.append((i*(.145-.14*y)+x,y,z))
                if j:
                    a=(j-1)*n+k;u=(j-1)*n+(k+1)%n;f.append((a,u,u+n,a+n))
        f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
        geometry(name,v,f,material,runner,sub=1)
    sneaker('Sole',[(.004,-.05,.068,.134),(.005,-.05,.078,.147),(.023,-.05,.079,.147),(.038,-.05,.078,.147),(.042,-.05,.075,.144)],sole)
    sneaker('Upper',[(.032,-.05,.075,.145),(.055,-.05,.076,.143),(.072,-.05,.074,.141),(.085,-.05,.069,.132),(.092,-.041,.068,.118),(.123,-.008,.065,.09),(.143,0,.064,.08)],shoe)
    for k in range(5):
        y=-.086-.014*k;z=.125-.0075*k
        x=(.145-.14*y)*i
        for sign in (-1,1):
            sphere(runner,(x+sign*.039,y,z-.006),(.005,.007,.005),silver,n=10)
        pipe(runner,[(x-.039,y,z-.006),(x,y-.003,z+.003),(x+.039,y,z-.006)],.0038,sole)
# Left arm and basket grip.
tube(body,[(-.132,0,1.33,.047),(-.18,0,1.31,.085),(-.211,.002,1.261,.075),(-.227,.002,1.18,.065),(-.245,-.012,1.106,.071),(-.266,-.064,1.067,.067),(-.295,-.13,1.046,.058),(-.309,-.167,1.029,.046)],fabric)
tube(body,[(-.301,-.14,1.047,.048),(-.31,-.17,1.034,.05),(-.318,-.19,1.023,.043)],rib)
sphere(wrist,(-.32,-.214,.993),(.061,.047,.045),skin)
for i in range(4):
    x=-.36+i*.026
    pipe(wrist,[(x,-.231,1.013),(x,-.25,.982),(x,-.24,.955),(x,-.218,.948,.6)],.0139,skin)
sphere(wrist,(-.27,-.227,.992),(.022,.02,.032),skin,(.3,-.56,.12))
# Open lattice shopping basket with a rigid hinged handle.
bx,by,bz=-.32,-.221,.563
box(bag,(bx,by,bz),(.452,.298,.019),pine,.008)
for i in [-1,1]:
    for j in range(17):box(bag,(bx+(j-8)*.0266,by+i*.143,bz+.1),(.014,.012,.208),pine,.003)
    for j in range(11):box(bag,(bx+i*.219,by+(j-5)*.0266,bz+.1),(.012,.014,.208),pine,.003)
    for k in [0,.084,.188]:
        box(bag,(bx,by+i*.144,bz+k+.013),(.464,.021,.023),green,.004)
        box(bag,(bx+i*.222,by,bz+k+.013),(.021,.307,.023),green,.004)
    pipe(bag,[(bx+i*.221,by,bz+.17),(bx+i*.221,by,.948),(bx+i*.159,by,.969),(bx,by,.969)],.009,gold)
box(bag,(bx,by,.969),(.201,.029,.028),dark,.013)
# Phone arm rotates around its elbow.
tube(body,[(.132,0,1.33,.047),(.18,0,1.31,.085),(.21,0,1.267,.074),(.23,-.005,1.199,.068),(.239,-.021,1.14,.074),(.25,-.052,1.077,.074),(.24,-.078,1.042,.05)],fabric)
tube(arm,[(.25,-.015,1.081,.04),(.25,-.051,1.056,.081),(.244,-.10,1.057,.072),(.238,-.144,1.086,.072),(.232,-.186,1.102,.067),(.224,-.22,1.13,.061),(.215,-.285,1.162,.054),(.2,-.328,1.179,.049)],fabric)
tube(arm,[(.207,-.292,1.164,.045),(.202,-.315,1.18,.05),(.191,-.349,1.193,.043)],rib)

# Rounded titanium iPhone Pro frame with recessed glass, a three-camera
# cluster, flash, depth sensor, Dynamic Island and separate side keys.
from mathutils import Euler
phone_angle=(.29,-.1,.14)
R=Euler(phone_angle).to_matrix()
def phone_at(x,y,z):
    return Vector((.139,-.407,1.266))+R@Vector((x,y,z))
titanium=mat('Natural titanium','c2b9a7',.32,.68)
back=mat('Frosted silver','b7b2a7',.43,.22)
inner=mat('Polished rim','716f6b',.18,.74)
flash=mat('Flash','fff2cb',.18)
def slab(x,y,z,w,h,depth,r,material):
    pts=[];faces=[]
    for dy in [-depth/2,depth/2]:
        for k,(a,c) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for i in range(9):
                t=(k+i/8)*pi/2
                pts.append(phone_at(x+a*(w/2-r)+r*cos(t),y+dy,z+c*(h/2-r)+r*sin(t)))
    faces=[tuple(range(36)),tuple(reversed(range(36,72)))]
    for j in range(36):
        n=(j+1)%36
        faces.append((j,j+36,n+36,n))
    ob=geometry(material.name,pts,faces,material,arm)
    for poly in ob.data.polygons[:2]:poly.use_smooth=False
    md=ob.modifiers.new('Chamfer','BEVEL');md.width=.00065;md.segments=2
slab(0,0,0,.101,.194,.013,.018,titanium)
slab(0,-.0068,0,.098,.191,.002,.017,back)
slab(0,.0068,0,.098,.191,.002,.017,glass)
slab(0,.008,0,.092,.185,.0018,.014,screen)
slab(0,.009,.083,.032,.009,.0015,.0044,glass)
slab(-.019,-.0092,.065,.055,.055,.005,.012,titanium)
for x,z in [(-.033,.078),(-.033,.052),(-.010,.065)]:
    for y,r,h,m in [(-.013,.0124,.004,inner),(-.015,.0108,.0032,glass),(-.017,.006,.0016,lens),(-.018,.0048,.001,glass)]:
        sphere(arm,phone_at(x,y,z),(r,h,r),m,phone_angle,n=28)
    sphere(arm,phone_at(x-.003,-.019,z+.003),(.0016,.0006,.0016),screen,phone_angle)
for z,m in [(.082,flash),(.048,glass)]:
    sphere(arm,phone_at(-.01,-.012,z),(.0045,.0017,.0045),m,phone_angle)
for x,z,h in [(-.0505,.026,.016),(-.0505,.005,.016),(.0505,.012,.026)]:
    box(arm,phone_at(x,0,z),(.002,.004,h),inner,.0009,phone_angle)
# Reflective apple inlay and leaf on the frosted back.
for x in [-.004,.004]:
    sphere(arm,phone_at(x,-.0079,.002),(.0072,.00052,.0095),inner,phone_angle)
sphere(arm,phone_at(.003,-.008,.014),(.0021,.00052,.0045),inner,(.29,.58,.14))
sphere(arm,phone_at(.011,-.0085,.005),(.004,.00042,.0041),back,phone_angle)
# Palm tapers into the cuff behind the glass. Model the grip in phone
# coordinates to keep the near finger pads tangent to the frosted back.
tube(arm,[(.193,-.335,1.182,.029),(.189,-.352,1.195,.033),
          (*phone_at(.035,.035,-.054),.031),(*phone_at(.037,.028,-.028),.025)],skin)
sphere(arm,phone_at(.035,.026,-.025),(.032,.019,.053),skin,phone_angle,n=32)
sphere(arm,phone_at(.057,.014,-.026),(.014,.019,.044),skin,phone_angle,n=28)
nail=mat('Nail','ecaf94')
for i,(z,x,r,tilt) in enumerate([(-.058,.034,.0076,.005),(-.038,.020,.0087,.004),
                                  (-.016,.016,.0093,.002),(.007,.025,.0085,.005)]):
    points=[(.045,.023,z-.009,1.25),(.059,.011,z-.005,1.13),
            (.058,-.006,z-.001,1.05),(.047,-.015,z,1.0),
            ((.047+x)/2,-.017,z+tilt*.46,.96),(x,-.016,z+tilt,.9)]
    pipe(arm,[(*phone_at(*t[:3]),t[3]) for t in points],r,skin)
    sphere(arm,phone_at(x,-.016,z+tilt),(r*.96,r*.89,r*.91),skin,phone_angle,n=22)
    sphere(arm,phone_at(x+.002,-.016-r*.84,z+tilt),(r*.72,.00135,r*.55),nail,phone_angle,n=20)
tube(arm,[(*phone_at(.026,.034,-.064),.021),(*phone_at(-.005,.027,-.045),.016),
          (*phone_at(-.044,.020,-.022),.013),(*phone_at(-.048,.018,.002),.008)],skin)
# Consolidate static pieces within each pivot for economical draw calls.
b.context.view_layer.update()
for parent in [runner,body,head,arm,wrist,bag]:
    parts=[o for o in parent.children if o.type in {'MESH','CURVE'} and not o.name.startswith(('Portrait','Bomber','Sleeve','Jeans'))]
    if not parts: continue
    b.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    b.context.view_layer.objects.active=parts[0]
    b.ops.object.convert(target='MESH')
    b.ops.object.join()
    active=b.context.object
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    active.name=parent.name+' geometry'
head.location.z-=.033
b.data.images.remove(ref)
b.ops.object.select_all(action='DESELECT')
b.ops.export_scene.gltf(filepath=str(root/'game'/'assets'/'Runner.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')

# Animate the same continuous skin in the authoring file and browser.
b.context.view_layer.update()
weights=bust.vertex_groups.new(name="Neck")
for v in bust.data.vertices:
    t=min(1.,max(0.,(v.co.z+1.016-1.383)/.065))
    if t:weights.add([v.index], t*t*(3-2*t),'REPLACE')
hook=bust.modifiers.new('Follow glance','HOOK')
hook.object=head
hook.vertex_group=weights.name
hook.matrix_inverse=head.matrix_world.inverted() @ bust.matrix_world
# Solid view reads a single color source. Give all unpainted pieces a
# matching vertex layer for Workbench, after the more compact GLB is written.
for o in sc.objects:
    if o.type!='MESH':continue
    d=o.data
    if not d.color_attributes:
        attr=d.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for poly in d.polygons:
            c=d.materials[poly.material_index].diffuse_color
            for i in poly.vertices:attr.data[i].color=c
    d.color_attributes.active_color_index=0

def studio(sh):
    sh.light='STUDIO'
    sh.studio_light='paint.sl'
    sh.color_type='VERTEX'
    sh.show_specular_highlight=True
    sh.show_cavity=True
    sh.cavity_type='WORLD'
    sh.curvature_ridge_factor=.4
    sh.cavity_ridge_factor=.35
    sh.cavity_valley_factor=.7
    sh.background_type='WORLD'

sc.world=b.data.worlds.new('Studio grey')
sc.world.color=(.118,.147,.16)
sc.view_settings.view_transform='Standard'
sc.render.engine='BLENDER_WORKBENCH'
sc.render.resolution_x=900
sc.render.resolution_y=1120
sc.render.resolution_percentage=100
studio(sc.display.shading)
target=Vector((-.093,0,.92))
def point(o):
    o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
cam=obj('Character camera',b.data.cameras.new('Portrait'),loc=(-.49,-4.6,1.46))
point(cam)
cam.data.lens=80
sc.camera=cam
for name,loc,power in [('Window',(-3,-4,4),330),('Fill',(3,-2,2),160),('Rim',(1,2,3),310)]:
    lt=b.data.lights.new(name,'AREA');lt.energy=power;lt.shape='DISK';lt.size=3
    point(obj(name,lt,loc=loc))
for screen in b.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        sp=area.spaces.active
        sp.shading.type='SOLID'
        studio(sp.shading)
        sp.overlay.show_overlays=False
        r=sp.region_3d
        sp.lens=64
        r.view_distance=3.18
        r.view_location=target
        r.view_rotation=cam.rotation_euler.to_quaternion()
        r.view_perspective='PERSP'
# A short loop of the same rest, notification and reading poses as in Three.
sc.render.fps=30
sc.frame_start=1
sc.frame_end=120
for frame,read in [(1,0),(29,0),(49,1),(94,1),(121,0)]:
    head.rotation_euler=(-.044+.525*read,-.023-.067*read,.095+read*.33)
    arm.rotation_euler=(.33-.52*read,0,.013*read)
    for o in (head,arm):o.keyframe_insert(data_path='rotation_euler',frame=frame)
for frame,swing in [(1,0),(31,1),(61,0),(91,-1),(121,0)]:
    bag.rotation_euler=(0,-.041*swing,.26+.037*swing)
    body.rotation_euler=(.021+.009*swing,-.017*swing,0)
    for o in (bag,body):o.keyframe_insert(data_path='rotation_euler',frame=frame)
sc.frame_set(1)
b.context.view_layer.objects.active=None
b.ops.wm.save_as_mainfile(filepath=str(out/'Runner.blend'),compress=True)
