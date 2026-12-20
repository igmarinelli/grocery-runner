"""Continuous portrait, throat and upper garment loops in portrait-pixel space."""
from math import cos, sin, pi, exp, sqrt

# row in reference, half-width of UV window, half-width, depth and front offset (mm)
profiles = {
'Leon': [
(100,5,4,8,-9),(111,75,58,66,-9),(145,124,96,98,-7),(196,151,117,118,-6),
(241,159,123,128,-4),(314,149,116,132,-4),(379,156,121,133,-4),(440,160,124,132,-3),
(485,146,115,126,0),(527,131,103,116,5),(563,115,91,104,10),
(588,109,86,96,12),(609,108,84,86,8),(622,115,90,81,1),(640,135,105,90,0),
(663,176,139,112,0),(684,233,181,125,0),(709,296,228,135,0),
(728,326,249,139,0),(761,338,258,145,0),(825,336,259,155,0),
(881,333,257,164,0),(948,326,251,170,0),(1016,319,246,171,0)],
'Joy': [
(193,7,5,10,-16),(212,75,60,62,-13),(249,125,100,98,-9),(305,153,122,120,-6),
(357,155,123,129,-6),(426,132,105,121,-4),(469,133,106,120,-4),(530,122,97,111,-1),
(560,104,83,100,5),(586,79,64,89,10),(611,74,59,80,10),(630,73,58,69,6),
(644,74,59,64,1),(657,84,66,69,0),(675,103,81,79,0),(698,132,105,95,0),
(720,164,130,110,0),(739,222,175,122,0),(755,255,201,125,0),
(783,271,214,129,0),(834,264,209,139,0),(875,257,205,151,0),
(924,259,206,167,0),(962,264,209,174,0),(1016,267,211,172,0)]}

# Anchor landmarks and sculpt using a smoothly interpolated radial profile.
def interpolate(rows,y):
    i=next(i for i in range(len(rows)-1) if rows[i+1][0]>=y)
    a,b,c,d=rows[max(0,i-1)],rows[i],rows[i+1],rows[min(i+2,len(rows)-1)]
    h=c[0]-b[0]
    t=(y-b[0])/h
    return [b[j]+(c[j]-b[j])*t*t*(3-2*t)+h*t*(1-t)*(
        (1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-b[j])/(d[0]-b[0])) for j in range(1,5)]

def sculpt(geo,grid,actor,name,face,h):
    male=name=='Leon'
    cx,cy,k,eye,nose,lip,chin=(384,351,.000776,315,375,454,612) if male else (1166,424,.000796,424,493,550,635)
    rows=profiles[name]
    pts=[];uv=[];n=112;count=176
    for j in range(count+1):
        y=rows[-1][0]-(rows[-1][0]-rows[0][0])*j/count
        radius,w,depth,offset=interpolate(rows,y)
        for i in range(n):
            t=2*pi*i/n
            u,c=sin(t),cos(t)
            x=radius*u
            def bump(dx,dy,wx,wy):
                return exp(-((abs(x)-dx)/wx)**2-((y-dy)/wy)**2)
            z=h+(cy-y)*k
            front=offset+depth*abs(c)**(.68 if y<chin-20 else .78)*(1 if c>0 else -1)
            if c>0:
                front+=c*(32*bump(0,nose,33,27)+16*bump(0,eye+26,19,65)+10*bump(33,nose,19,20)-11*bump(65,eye,42,30)+9*bump(83,nose,50,42)+14*bump(0,lip,69,34))
                # An undercut for the chin, then the paired neck muscles and collar.
                front+=c*(17*bump(0,chin-28,62,38)-7*bump(0,chin+18,51,21)+
                    4*bump(46,chin+32,16,39)+7*bump(135 if male else 120,692 if male else 746,40,36))
                strap=(209+(y-803)*.15) if male else (162+(y-803)*.25)
                front+=c*(5*bump(strap,827,29,116)+4*bump(strap,846,35,15)+
                    4*bump(0,883,201,9)+2.4*sin(y*.083+abs(x)*.073)*bump(258,919,58,149))
                if not male:front+=c*12*bump(123,953,90,74)
            pts.append((.001*w*u,-.001*front,z))
            tx=cx+x if c>=0 else cx+(1 if x>0 else -1)*radius*(.996+.025*c)
            uv.append((tx/1536,1-y/1024))
    return geo(actor,name+'Bust',pts,grid(n,count+1),face,uv)

def elbow_mesh(geo,grid,actor,name,skin,elbow,upper,wrist,r):
    """Sweep one section from beneath the sleeve, round the elbow to the wrist."""
    from mathutils import Vector
    U=upper.normalized()
    W=Vector(wrist).normalized()
    side=U.cross(W).normalized()
    pts=[];uv=[]
    n=28
    # (distance up the bicep, distance along forearm, radius, bend)
    rows=[(.147,0,.81,0),(.116,0,.78,0),(.086,0,.74,0),(.064,0,.706,.04),
          (.041,.002,.68,.14),(.023,.007,.672,.29),(.011,.013,.677,.5),
          (.006,.026,.69,.66),(.003,.043,.697,.81),(0,.068,.684,.96),
          (0,.101,.661,1),(0,.14,.609,1),(0,.18,.548,1),(0,.214,.478,1),
          (0,.261,.421,1),(0,.292,.399,1),(0,.31,.405,1),(0,.328,.287,1)]
    for up,fwd,rad,bend in rows:
        center=elbow+U*up+W*fwd
        axis=(-U).lerp(W,bend).normalized()
        cross=axis.cross(side)
        for i in range(n):
            t=2*pi*i/n
            a=r*rad*(1+.024*cos(3*t+fwd*18))
            v=center+a*(side*cos(t)+cross*sin(t)*(1-.11*bend))
            pts.append(v)
            uv.append((bend,0))
    geo(actor,name+'Elbow',pts,grid(n,len(rows)),skin,uv)
