"""Local architectural charts and photo-interpreted planting for the hill."""
import json, math, runpy
from pathlib import Path
import numpy as np
import rasterio
import shapely as sh

root=Path(__file__).resolve().parents[1]
out=root/'public/data'
def read(name):
    return json.loads((out/name).read_text())
source=runpy.run_path(str(root/'scripts/prepare-landmarks.py'))
hill=read('hill.json')
H=np.fromfile(out/'hill-heights.bin','<u2').reshape(hill['rows'],hill['columns'])/1000
with rasterio.open(out/'hill-paving.png') as f:
    mask=f.read(1)
def ground(x,z):
    return float(H[round((z+230)*2),round((x+262)*2)])
def paving(x,z):
    return mask[int((-94-z)*16),int((x+262)*16)]

# Hand-traced crown centres in a 900 px wide reference of SWISSIMAGE.
# Radius in metres, positions adjusted to avoid walls, paving and roof edges.
crowns=[
 (89,291,3.1),(155,297,4.3),(138,321,4.2),(135,355,4.6),(152,398,4.5),
 (196,374,3.5),(204,319,4.2),(199,273,4.5),(234,263,4.3),(265,240,4.6),
 (294,224,6.3),(313,251,4.6),(224,425,4.3),(240,451,4.5),(247,501,5.4),
 (171,495,5),(205,482,4),(116,445,4),(138,426,4),(174,433,3.4),
 (326,449,5.8),(366,426,3.3),(446,397,4.8),(476,383,3.8),(501,370,3.7),
 (538,364,4.2),(521,327,4.2),(549,295,3.4),(565,323,3.6),(549,400,4.6),
 (488,424,3.3),(456,439,3.4),(422,452,3.6),(354,481,2.5),
 (631,306,2.1),(622,334,1.55),(669,336,1.8),(701,312,1.9),(731,296,2.2),
 (755,284,1.6),(773,273,1.4)]
for u,v in [(70,254),(103,241),(125,232),(155,216),(185,201),(211,184),(237,173),
            (262,148),(284,139),(308,121),(338,106),(363,91),(389,76),(413,62),
            (442,45),(476,34),(509,19),(166,236),(221,206),(289,176),(349,139),
            (381,109),(410,95),(746,68),(745,115),(764,154),(789,197),(839,245)]:
    crowns.append((u,v,4.5))
shells=[]
neighbors=[]
for b in source['manifest']['buildings']:
    a,y,c,d,Y,e=b['bounds']
    if d<-262 or a>-66 or e<-230 or c>-94 or d-a>250:continue
    footprint=source['footprint'](b)
    if footprint.is_empty:continue
    shells.append(footprint)
    if b['id'][3:8] in {'38716','47CCD','3DFD7','9AD78','43BD2','9617C','F9C73','47784','3378D','9241D','1E977','A52F4','FED5A','635B5'}:
        neighbors.append(b)
stairs=[sh.LineString(f['points']).buffer(f['width']/2+.45) for f in hill['flights']]
walls=[sh.LineString(w['points']).buffer(.47) for w in hill['walls']]
buildings=sh.union_all(shells)
blocked=sh.union_all([*stairs,*walls])
trees=[]
def valid(x,z):
    return -260<x<-68 and -228<z<-96 and paving(x,z) in (0,16)
for u,v,r in crowns:
    X,Z=u*210/900-270,v*210/900-240
    candidates=[]
    for k in range(240):
        delta=math.sqrt(k)*.22
        x,z=round(X+math.cos(k*2.4)*delta,2),round(Z+math.sin(k*2.4)*delta,2)
        if not valid(x,z):continue
        p=sh.Point(x,z)
        if blocked.intersects(p):continue
        if any(math.hypot(a-x,b-z)<.67*(c+r) for a,b,c in trees):continue
        clearance=buildings.distance(p)
        if clearance<max(.95,r*.52):continue
        if max(abs(ground(x,z)-ground(x+dx,z+dz)) for dx,dz in [(.45,0),(-.45,0),(0,.45),(0,-.45)])>.87:continue
        radius=min(r,clearance*.98)
        candidates.append((delta+(r-radius)*1.4,x,z,round(radius,2)))
        if radius==r:break
    if candidates:
        _,x,z,radius=min(candidates)
        trees.append([x,z,radius])

# Low planting follows mapped garden outlines. Keep a margin at all paving.
shrubs=[]
for z in np.arange(-211,-151,.68):
    for x in np.arange(-191,-84,.7):
        if paving(x,z)!=16 or buildings.distance(sh.Point(x,z))<.68:continue
        if any(paving(x+dx,z+dz)!=16 for dx,dz in [(.75,0),(-.75,0),(0,.75),(0,-.75)]):
            if min(abs(ground(x,z)-ground(x+.5,z)),abs(ground(x,z)-ground(x,z+.5)))<.35:
                shrubs.append([round(x,2),round(z,2)])

def facade_layout(b):
    charts=[]
    r=b['meshes']['walls']
    triangles=source['decoded']['walls'][r['firstVertex']:r['firstVertex']+r['vertexCount']].reshape(-1,3,3)
    starts={np.round(t,3).tobytes():r['firstVertex']+i*3 for i,t in enumerate(triangles)}
    for f in source['facets'](b):
        if f['area']<9 or f['maxU']-f['minU']<1.9:continue
        tangent=np.array(f['tangent'])
        wall=sh.union_all([sh.Polygon([(np.dot(v,tangent),v[1]) for v in t]) for t in f['triangles']])
        # A tiny tolerance joins triangles separated only by export rounding.
        wall=wall.buffer(.012).buffer(-.012)
        a,lo,c,hi=wall.bounds
        if not math.isfinite(a):continue
        layout=[];doors=[]
        nx,_,nz=f['normal']
        def point(u):
            return (f['p0'][0]-nz*u,f['p0'][2]+nx*u)
        count=max(1,round((c-a)/3.05))
        for i in range(count):
            u=a+(i+.5)*(c-a)/count
            x,z=point(u)
            if not (-255<x<-68 and -225<z<-95):continue
            base=ground(x+nx*.45,z+nz*.45)
            if buildings.contains(sh.Point(x+nx*1.25,z+nz*1.25)):continue
            door=i==count//2 and count>=3 and wall.covers(sh.box(u-.91,base,u+.91,base+2.7))
            if door:doors.append([round(x,3),round(base,3),round(z,3)])
            for y in np.arange(hi-2.74,lo,-3.24):
                if y<base+(2.94 if door else .29) or not wall.covers(sh.box(u-.75,y-.2,u+.75,y+1.97)):continue
                shutters=wall.covers(sh.box(u-1.29,y-.1,u+1.29,y+1.86)) and (c-a)/count>2.68
                layout.append([round(x,3),round(y,3),round(z,3),int(shutters)])
        if layout or doors:
            indices=[starts[np.asarray(t,dtype='<f4').tobytes()] for t in f['triangles']]
            charts.append(dict(n=[round(nx,5),round(nz,5)],windows=layout,doors=doors,triangles=indices))
    return charts

houses=[]
for b in neighbors:
    charts=facade_layout(b)
    if not charts:continue
    r=b['meshes']['roofs']
    roof=source['decoded']['roofs'][r['firstVertex']:r['firstVertex']+r['vertexCount']].reshape(-1,3,3)
    ridges=[]
    for tri in roof:
        for i in range(3):
            a,c=tri[i],tri[(i+1)%3]
            if abs(a[1]-c[1])>.22 or np.linalg.norm(a-c)<4:continue
            if a[1]<b['bounds'][4]-2.6 or tri[(i+2)%3][1]>a[1]-.8:continue
            if any(np.linalg.norm((a+c)/2-mid)<3 for mid in ridges):continue
            ridges.append((a+c)/2)
    dormers=[]
    for tri in roof.astype(float):
        normal=np.cross(tri[1]-tri[0],tri[2]-tri[0])
        if np.linalg.norm(normal)<15:continue
        normal/=np.linalg.norm(normal)
        if normal[1]<0:normal=-normal
        if not .56<normal[1]<.91:continue
        nx,nz=normal[[0,2]]/np.linalg.norm(normal[[0,2]])
        plane=sh.Polygon(tri[:,[0,2]])
        x,z=tri[:,[0,2]].mean(axis=0)
        if not plane.buffer(-.83).covers(sh.Point(x,z)):continue
        if any(math.hypot(x-v[0],z-v[2])<5.6 for v in ridges+dormers):continue
        if tri[:,1].mean()>b['bounds'][4]-2.9:continue
        dormers.append([float(x),float(tri[:,1].mean()),float(z),nx,nz])
    houses.append(dict(id=b['id'],charts=charts,stacks=np.round(np.array(ridges,dtype=float),3).tolist(),
                       dormers=np.round(dormers,4).tolist()))
result=dict(trees=trees,shrubs=shrubs,houses=houses,source='© swisstopo, © OpenStreetMap contributors (ODbL). Interpreted crown locations and façade details.')
(out/'district.json').write_text(json.dumps(result,separators=(',',':')))
print(len(trees),'trees',len(shrubs),'shrubs',len(houses),'houses',sum(len(c['windows']) for h in houses for c in h['charts']),'windows')
print(sum(len(c['doors']) for h in houses for c in h['charts']),'doors')
