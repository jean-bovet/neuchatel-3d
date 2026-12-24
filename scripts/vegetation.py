"""Download/cache bounded OSM vegetation, projected identically to geography.py."""
import json
from geography import session,RAW,OUT,ORIGIN
from map_json import dumps
from pyproj import Transformer
from shapely.geometry import Polygon
project=Transformer.from_crs(4326,2056,always_xy=True)
def point(p):
    e,n=project.transform(p['lon'],p['lat'])
    return [round(e-ORIGIN[0],2),round(ORIGIN[1]-n,2)]
path=RAW/'osm-vegetation.json'
query='[out:json][timeout:90];(way[landuse=forest](46.97,6.88,47.025,6.97);way[natural=wood](46.97,6.88,47.025,6.97);way[landuse=vineyard](46.97,6.88,47.025,6.97);node[natural=tree](46.97,6.88,47.025,6.97););out geom;'
if not path.exists():
    r=session.post('https://overpass-api.de/api/interpreter',data={'data':query},timeout=120)
    r.raise_for_status();path.write_bytes(r.content)
data=json.loads(path.read_text())
out={'origin':ORIGIN,'forests':[],'trees':[],'vineyards':[],'features':[],'source':{'provider':'OpenStreetMap contributors','license':'ODbL 1.0','downloadDate':'2026-12-15','endpoint':'https://overpass-api.de/api/interpreter','bbox':[6.88,46.97,6.97,47.025],'query':query,'limitations':'Closed tagged ways only; forest multipolygon relations and untagged trees are not included.'}}
for el in data['elements']:
    tags=el.get('tags',{})
    if el['type']=='node':
        out['trees'].append(point(el));kind='tree'
    elif el.get('geometry') and el['geometry'][0]==el['geometry'][-1]:
        kind='vineyard' if tags.get('landuse')=='vineyard' else 'forest'
        polygon=[point(p) for p in el['geometry']]
        if not Polygon(polygon).is_valid:continue
        out['vineyards' if kind=='vineyard' else 'forests'].append(polygon)
    else:continue
    out['features'].append({'type':el['type'],'id':el['id'],'kind':kind,'tags':tags})
(OUT/'vegetation.json').write_text(dumps(out))
print({k:len(out[k]) for k in ['forests','trees','vineyards']},flush=True)
