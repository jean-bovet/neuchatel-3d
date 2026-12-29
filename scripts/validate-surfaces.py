"""Check pedestrian polygons against their original local OSM geometry/tags."""
from download.raw_cache import cache_dir
import json
from pathlib import Path
from pyproj import Transformer
from shapely.geometry import Polygon

ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'public/data/historic-surfaces.json').read_text())
raw=json.loads((cache_dir()/d['sourceCache']).read_text())
source={e['id']:e for e in raw['elements'] if e['type']=='way'}
project=Transformer.from_crs(4326,2056,always_xy=True)
assert d['origin']==[2561200,1204500,429] and d['license']=='ODbL-1.0'
assert {26203788,31566423,44027183}<={p['id'] for p in d['polygons']}
for p in d['polygons']:
    polygon=Polygon(p['points']);original=source[p['id']]
    assert polygon.is_valid and polygon.exterior.is_closed
    assert abs(polygon.area-p['area'])<.02
    assert p['tags']==original['tags']
    assert p['tags'].get('layer','0')=='0' and p['tags'].get('tunnel','no')=='no'
    assert len(p['points'])==len(original['geometry'])
    for (x,z),point in zip(p['points'],original['geometry']):
        e,n=project.transform(point['lon'],point['lat'])
        assert abs(e-2561200-x)<.00051 and abs(1204500-n-z)<.00051
    if p['id']==31566423:assert 'inferred' in p['materialEvidence']
print('PASS: actual historic polygon closure, LV95 positions, material evidence and unchanged OSM source tags')
