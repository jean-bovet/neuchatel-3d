"""Render-only castle hill relief and paving. Run after geography.py."""
import json
from download.raw_cache import cache_dir
from pathlib import Path
import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from pyproj import Transformer
import shapely as sh

root=Path(__file__).resolve().parents[1]
raw=cache_dir()
out=root/'public/data'
def read(path):
    return json.loads(path.read_text())

source=raw/'hill-map.json'
if not source.exists():
    import requests
    response=requests.get('https://api.openstreetmap.org/api/0.6/map.json?bbox=6.9251,46.9911,6.9278,46.9928',timeout=45)
    response.raise_for_status()
    source.write_bytes(response.content)
elements=read(source)['elements']
project=Transformer.from_crs(4326,2056,always_xy=True)
def local(node):
    e,n=project.transform(node['lon'],node['lat'])
    return [round(e-2561200,3),round(1204500-n,3)]
nodes={n['id']:local(n) for n in elements if n['type']=='node'}
walls=[dict(id=w['id'],points=[nodes[i] for i in w['nodes']]) for w in elements
       if w['type']=='way' and w.get('tags',{}).get('barrier')=='wall'
       and w['id'] in [31584529,31584530,31584531,31584532,31584533,31584671,31584672,31584673,31584674,31584675]]
roads={r['id']:r for r in read(out/'geography.json')['roads']}
tags={r['id']:r.get('tags',{}) for r in read(raw/'osm-geography.json')['elements'] if r['type']=='way'}
areas={a['id']:sh.Polygon(a['points']) for a in read(out/'historic-surfaces.json')['polygons']}
parvis,court=areas[44027183],areas[31566423]
# Bounds coincide with vertices of the 4 m core mesh.
x0,z0,w,h=-262,-230,196,136
z,x=np.mgrid[z0:z0+h+.1:.5,x0:x0+w+.1:.5]
def bilinear(grid,i,j):
    a,b=i.astype(int),j.astype(int)
    u,v=i-a,j-b
    return (grid[b,a]*(1-u)+grid[b,a+1]*u)*(1-v)+(grid[b+1,a]*(1-u)+grid[b+1,a+1]*u)*v
tiles=[]
for east in (2560,2561):
    with rasterio.open(next(raw.glob(f'swissalti3d_*_{east}-1204_2_2056_5728.tif'))) as src:
        tiles.append(src.read(1))
native=np.hstack(tiles)
def elevation(x,z):
    return bilinear(native,(np.asarray(x)+1199)/2,(np.asarray(z)+499)/2)-429
heights=elevation(x,z)
def ease(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)
def blend(level,weight):
    heights[:]+=weight*(level-heights)
def drape(feature,level,feather):
    a,b,c,d=feature.bounds
    mask=(x>=a-feather)&(x<=c+feather)&(z>=b-feather)&(z<=d+feather)
    dist=sh.distance(feature,sh.points(x[mask],z[mask]))
    heights[mask]+=ease(1-dist/feather)*(level-heights[mask])
# Keep the two sides of the measured retaining wall distinct. The source
# raster interpolates across the vertical drop, forming mounds in the road.
wall=np.array([[-193.91,-131.45],[-171.10,-140.81],[-156.50,-146.17],
               [-145.44,-149.76],[-141.68,-151.62],[-136.14,-155.24]])
dist=z-np.interp(x,*wall.T)
toe=np.interp(x,[-194,-182,-176,-138,-136],[37.5,34.5,35.35,37.85,38.1])
blend(np.where(dist<-.17,43.23,toe),ease((x+194)/1.5)*ease((-135-x)/2)*ease((6+dist)/2)*ease((9-dist)/3))
# At the curved east end the exposed face turns north. Interpolate the
# street-side toe separately to keep the terrace out of the access road.
turn=np.array([[-172.65,-140],[-168.4,-137.74],[-161.02,-134.02],
               [-159.51,-133.62],[-158.32,-133.75],[-156.81,-134.31],
               [-155.24,-136.14],[-151.62,-141.68]])
outside=x-np.interp(z,*turn.T)
foot=np.interp(z,[-173,-163,-157,-152],[41.35,39.36,38.7,37.76])
blend(foot,ease((z+173)/2)*ease((-151-z)/2)*ease((outside+.85)/.67)*ease((6-outside)/2))
# Flatten building-edge pits in the elevation raster.
drape(parvis,43.35,1.65)
drape(court,43.02,1.8)
def grade(line,levels,width,feather,drop=0):
    a,b,c,d=line.bounds
    margin=width/2+feather
    mask=(x>=a-margin)&(x<=c+margin)&(z>=b-margin)&(z<=d+margin)
    pts=sh.points(x[mask],z[mask])
    distance=sh.distance(line,pts)
    stations=np.r_[0,np.linalg.norm(np.diff(line.coords,axis=0),axis=1).cumsum()]
    station=sh.line_locate_point(line,pts)
    y=np.interp(station,stations,levels)
    recess=drop*ease(np.minimum(station,line.length-station)/.75)
    heights[mask]+=ease((margin-distance)/feather)*(y-recess-heights[mask])

streets={31695806:4.35,374180938:4.65,44027184:3.1,114541529:3.2,
         31584709:3.45,1434667372:3.2,167596653:1.8,498101387:1.85,1436510439:1.65}
paths={}
for key,width in streets.items():
    line=sh.LineString(roads[key]['points'])
    paths[key]=line.buffer(width/2,quad_segs=6)
    if key in (31695806,374180938,44027184,114541529,31584709,1434667372):
        # Common landing heights at shared nodes, estimated from the local DEM.
        levels={31695806:[32.1,33.4,34.15,34.95,37.42,37.8,38.21,38.62,38.73,38.93,39.45,41.8,43.2,43.55],
                374180938:[19.85,20.7,21.55,24.5,27.45,28.5,29.85,32.1],
                44027184:[41.8,42.71],114541529:[43.2,43.2],
                31584709:[37.84,37.54],1434667372:[33.98,33.4]}[key]
        grade(line,levels,width+(3.1 if key in (31695806,374180938) else 0),1.4)

# Widths and individual rises are inferred. Counts and handrails are mapped.
# The two upper ways of the Escalier du Château are not one even ramp. Their
# flights and landings are cut at metres along the mapped way, read from
# swissALTI3D 2021 (2 m) and checked on the author's own photographs (October
# 2026): a long flight, a landing at the bend, a shorter flight and a long
# landing across the join of the two ways. The mapped riser totals are kept
# (59 = 41 + 18, and 43). The photographs suggest one more short landing in
# the 18-riser flight, which the survey cannot place: it is left out.
from shapely.ops import substring
upper,lower=(sh.LineString(roads[k]['points']) for k in (27358278,498101388))
# The first riser is 4.6 m from the mapped end, which lies in the street
# above: the survey keeps the street level until there.
top=4.6
# The landing at the bend is the whole middle leg of the upper way.
bend,turn,foot=(upper.project(sh.Point(p)) for p in upper.coords[2:5])
cuts={27358278:[(top,bend,38.73,31.9,41),(turn,foot,31.85,28.95,18)],
      498101388:[(2.2,lower.length,28.85,21.51,43)]}
flights=[]
landings=[]
def piece(line,a,b):
    return [[round(x,2),round(z,2)] for x,z in substring(line,a,b).coords]
def landing(parts):
    # Parts are (line, from, to, width, level at from, level at to), end to end.
    pts,widths,levels=[],[],[]
    for line,a,b,width,start,end in parts:
        sub=piece(line,a,b)
        run=sh.LineString(sub)
        for p in sub[1 if pts else 0:]:
            pts.append(p)
            widths.append(width)
            levels.append(round(start+(end-start)*run.project(sh.Point(p),normalized=True),2))
    grade(sh.LineString(pts),levels,max(widths)+.55,1.45,.13)
    # One row per point: east, south, width and level.
    landings.append(dict(points=[[*p,w,y] for p,w,y in zip(pts,widths,levels)]))
# Beside the long flight a sett ramp fills the 1.8 m between the steps and the
# castle wall (photographs; the width is the gap left by the surveyed wall).
# It starts 1.4 m down the flight, below the wall corner at the street.
rampTop=round(38.73+(31.9-38.73)*(6-top)/(bend-top),2)
ramp=[[x,round(z-2.375,2)] for x,z in piece(upper,6,bend)]
rampLevels=[round(rampTop+(31.9-rampTop)*i,2) for i in sh.line_locate_point(sh.LineString(ramp),sh.points(ramp),normalized=True)]
grade(sh.LineString(ramp),rampLevels,1.8,.5)
landings.append(dict(points=[[*p,1.8,y] for p,y in zip(ramp,rampLevels)],plain=1))
# Landings first: the round end of a graded line reaches past it, and a
# flight must keep its own slope to its last riser.
landing([(upper,bend,turn,2.95,31.9,31.85)])
landing([(upper,foot,upper.length,2.95,28.95,28.9),(lower,0,2.2,2.48,28.9,28.85)])
for key,width,start,end in [
    (27358278,2.95,38.73,28.9),(498101388,2.48,28.9,21.51),
    (498101389,2.24,21.51,20.51),(1436510440,2.24,20.51,19.85),
    (31584708,3.98,43.35,37.84),(31584711,3.38,37.54,33.98),
    (31695280,2.3,43.04,43.35),(31695281,2.27,43.04,43.35),
    (31695282,1.84,42.75,43.35),(31695283,2.1,44.96,43.35),
    (31695284,2.24,44.16,43.35)]:
    line=sh.LineString(roads[key]['points'])
    for a,b,top,low,count in cuts.get(key,[(0,line.length,start,end,int(tags[key]['step_count']))]):
        pts=piece(line,a,b)
        run=sh.LineString(pts)
        levels=[top+(low-top)*run.project(sh.Point(p),normalized=True) for p in pts]
        grade(run,levels,width+(.98 if key==27358278 else .55),1.45,.13)
        flights.append(dict(id=key,points=pts,width=width,start=top,end=low,
                            count=count,rail=tags[key].get('handrail')=='yes'))
for key in cuts:
    assert sum(f['count'] for f in flights if f['id']==key)==int(tags[key]['step_count'])
assert sum(f['count'] for f in flights if f['id'] in (27358278,498101388,498101389,1436510440))==112
core=read(out/'terrain-core.json')['terrain']
base=np.array(core['heights']).reshape(core['rows'],core['columns'])
edge=np.minimum.reduce([x-x0,z-z0,x0+w-x,z0+h-z])
blend(bilinear(base,(x-core['minX'])/4,(z-core['minZ'])/4)-429,1-ease(edge/5))
assert np.isfinite(heights).all() and heights.min()>0
np.round(heights*1000).astype('<u2').tofile(out/'hill-heights.bin')

# One continuous mask prevents overlapping street ribbons at junctions.
street=sh.union_all([paths[k] for k in streets if tags[k].get('surface')!='fine_gravel'])
gravel=sh.union_all([paths[k] for k in streets if tags[k].get('surface')=='fine_gravel'])
square=sh.union_all([parvis,court])
paved=sh.union_all([square,street])
border=paved.difference(paved.buffer(-.38))
channels=street.difference(street.buffer(-.58)).difference(border).difference(square)
strips=sh.union_all([sh.LineString(roads[k]['points']).buffer(.46) for k in [1434667369,1434667370,1434667371]]).intersection(parvis)
lawns=sh.union_all([sh.Polygon([nodes[i] for i in w['nodes']]) for w in elements
                    if w['type']=='way' and w.get('tags',{}).get('leisure')=='park' and w['id']!=259851138])
sidewalk=sh.union_all([paths[k].buffer(1.35) for k in (31695806,374180938)])
courtDrain=court.buffer(-.45).difference(court.buffer(-.68))
layers=[(sidewalk,182),(gravel,32),(street,76),(parvis,115),(court,147),(strips,182),(border,214),
        (channels,250),(courtDrain,250),(lawns.buffer(.3).intersection(court),214),(lawns,16)]
scale=16
array=rasterize(layers,out_shape=(h*scale,w*scale),transform=from_origin(x0,z0+h,1/scale,1/scale),dtype='uint8')
with rasterio.open(out/'hill-paving.png','w',driver='PNG',width=w*scale,height=h*scale,count=1,dtype='uint8') as dst:
    dst.write(array,1)
gaps=sh.union_all([sh.LineString(roads[f['id']]['points']).buffer(f['width']/2+.25) for f in flights])
curbs=[]
for line in sh.get_parts(street.boundary.difference(square.buffer(.25)).difference(gaps)):
    if line.length>1:
        curbs.append(np.round(sh.segmentize(line,1).coords,3).tolist())
meta=dict(minX=x0,minZ=z0,width=w,depth=h,columns=x.shape[1],rows=x.shape[0],
          walls=walls,flights=flights,landings=landings,curbs=curbs,streets=streets,retainingEdge=wall.tolist(),
          replaced=[*streets,1434667369,1434667370,1434667371,*dict.fromkeys(f['id'] for f in flights),44027183,31566423],
          source='© OpenStreetMap contributors (ODbL), © swisstopo swissALTI3D. Render heights relative to 429 m LN02 in millimetres.')
(out/'hill.json').write_text(json.dumps(meta,separators=(',',':')))
print(len(walls),'walls,',len(flights),'flights,',len(landings),'landings,',sum(f['count'] for f in flights),'steps,',len(curbs),'curb runs')
