"""Offline geographic regression checks; run with .venv/bin/python."""
from download.raw_cache import cache_dir
import json, math, pathlib
import numpy as np
import rasterio
from pyproj import Transformer
from shapely.geometry import Polygon, Point

ROOT=pathlib.Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'public/data/geography.json').read_text())
assert d['origin']==[2561200,1204500,429], 'Origin must match building conversion'
t=d['terrain'];h=np.asarray(t['heights']).reshape(t['rows'],t['columns'])
assert np.isfinite(h).all() and 420<h.min()<435 and 850<h.max()<1100
assert t['datum']=='LN02' and t['resolution']==20
assert math.isclose(t['width']/(t['columns']-1),20)
assert math.isclose(t['depth']/(t['rows']-1),20)
assert (t['minX'],t['minZ'])==(-2990,-2490), 'Pixel centers must align with aerial bounds'
lake=max((Polygon(p) for p in d['water']),key=lambda p:p.area)
assert lake.is_valid and lake.exterior.is_closed
assert 210e6<lake.area<220e6, 'Lake must be full Neuchatel outline, not a pond'
mask=t['waterMask']
assert len(mask)==h.size and all(isinstance(v,bool) for v in mask)
assert 10000<sum(mask)<60000, 'Water mask must cover lake, not entire terrain'
for r in range(0,t['rows'],17):
    for c in range(0,t['columns'],19):
        point=Point(t['minX']+20*c,t['minZ']+20*r)
        assert mask[r*t['columns']+c]==lake.buffer(8).contains(point)
# Height samples must remain measured values even beneath the mask.
assert max(v for v,m in zip(t['heights'],mask) if m)>429
project=Transformer.from_crs(4326,2056,always_xy=True)
inverse=Transformer.from_crs(2056,4326,always_xy=True)
def local(lon,lat):
    e,n=project.transform(lon,lat)
    return e-d['origin'][0],d['origin'][1]-n
landmarks={'Collegiale':(6.9257,46.9927),'Chateau':(6.9267,46.9922),'Port':(6.9354,46.9890),'Station':(6.9358,46.9967)}
for name,(lon,lat) in landmarks.items():
    x,z=local(lon,lat)
    assert -1500<x<1500 and -1500<z<1500, name
    c=round((x-t['minX'])/20);r=round((z-t['minZ'])/20)
    if name in ['Collegiale','Chateau']:assert 440<h[r,c]<490,(name,h[r,c])
    if name=='Station':assert 460<h[r,c]<510,(name,h[r,c])
    if name=='Port':assert lake.distance(Point(x,z))<150
    lon2,lat2=inverse.transform(x+d['origin'][0],d['origin'][1]-z)
    assert abs(lon-lon2)<1e-7 and abs(lat-lat2)<1e-7
raw=json.loads((cache_dir()/'osm-geography.json').read_text())
source={e['id']:e for e in raw['elements'] if e['type']=='way'}
for road in d['roads']:
    el=source[road['id']]
    x,z=local(el['geometry'][0]['lon'],el['geometry'][0]['lat'])
    assert abs(x-road['points'][0][0])<.011 and abs(z-road['points'][0][1])<.011
    for key in ['bridge','tunnel']:assert road[key]==el.get('tags',{}).get(key,'')
    # Graded paths can omit an empty layer. Explicit layers must still match OSM.
    assert road.get('layer','')==el.get('tags',{}).get('layer','')
assert any(r['tunnel'] for r in d['roads']) and any(r['bridge'] for r in d['roads'])
assert len(d['railFeatures'])==len(d['rails'])
core=json.loads((ROOT/'public/data/terrain-core.json').read_text())
assert core['origin']==d['origin']
ct=core['terrain']
assert (ct['minX'],ct['minZ'],ct['width'],ct['depth'],ct['columns'],ct['rows'],ct['resolution'])==(-990,-990,2000,1600,501,401,4)
assert len(ct['heights'])==501*401 and len(ct['waterMask'])==501*401
assert ct['datum']=='LN02' and 420<min(ct['heights'])<435 and 480<max(ct['heights'])<650
assert (ct['minX']-t['minX'])%20==0 and (ct['minZ']-t['minZ'])%20==0
# Independent checks against original native 2m raster samples: exact core
# nodes lie midway between four source pixel centers (odd LV95 metres).
datasets=[rasterio.open(cache_dir()/name) for name in ct['assets']]
for r in range(0,401,61):
    for c in range(0,501,71):
        e=d['origin'][0]+ct['minX']+4*c;n=d['origin'][1]-ct['minZ']-4*r
        samples=[]
        for de,dn in [(-1,-1),(-1,1),(1,-1),(1,1)]:
            x,y=e+de,n+dn
            source=next(ds for ds in datasets if ds.bounds.left<=x<ds.bounds.right and ds.bounds.bottom<=y<ds.bounds.top)
            samples.append(float(next(source.sample([(x,y)]))[0]))
        assert abs(sum(samples)/4-ct['heights'][r*501+c])<.011
        assert ct['waterMask'][r*501+c]==lake.buffer(8).contains(Point(e-d['origin'][0],d['origin'][1]-n))
for dataset in datasets:dataset.close()
vegetation_path=ROOT/'public/data/vegetation.json'
if vegetation_path.exists():
    vegetation=json.loads(vegetation_path.read_text())
    assert vegetation['origin']==d['origin']
    assert vegetation['source']['license']=='ODbL 1.0'
    assert vegetation['forests'] and vegetation['trees']
    for ring in vegetation['forests']+vegetation['vineyards']:
        assert ring[0]==ring[-1] and Polygon(ring).is_valid
    for x,z in vegetation['trees']:
        assert -5000<x<5000 and -5000<z<5000
print('PASS: LV95/local alignment, LN02 terrain, pixel centers, lake closure/area, landmark elevations, all road projections and structure tags')
