"""Export actual mapped pedestrian ground areas, preserving material evidence."""
import json
from download.raw_cache import cache_dir
from pathlib import Path
import requests
from pyproj import Transformer
from shapely.geometry import Polygon

ROOT=Path(__file__).resolve().parents[1]
RAW=cache_dir()/'osm-historic-surfaces.json'
RAW.parent.mkdir(parents=True, exist_ok=True)
CACHED=cache_dir()/'osm-geography.json'
QUERY='[out:json][timeout:60];(way[area=yes][highway](46.987,6.920,46.995,6.940);way["area:highway"](46.987,6.920,46.995,6.940);way[place=square](46.987,6.920,46.995,6.940);relation[type=multipolygon][highway=pedestrian](46.987,6.920,46.995,6.940););out geom;'
if not RAW.exists() and not CACHED.exists():
    for host in ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']:
        try:
            response=requests.post(host,data={'data':QUERY},timeout=90);response.raise_for_status();RAW.write_bytes(response.content);break
        except requests.RequestException as error:print(error,flush=True)
    if not RAW.exists():raise RuntimeError('No historic surface source downloaded; run geography.py first to use its local source cache')
source_path=RAW if RAW.exists() else CACHED
elements=json.loads(source_path.read_text())['elements']
project=Transformer.from_crs(4326,2056,always_xy=True)
polygons=[]
for element in elements:
    tags=element.get('tags',{});geometry=element.get('geometry',[])
    if element['type']!='way' or len(geometry)<4 or geometry[0]!=geometry[-1]:continue
    if not any(6.920<=p['lon']<=6.940 and 46.987<=p['lat']<=46.995 for p in geometry):continue
    if tags.get('area')!='yes' and 'area:highway' not in tags and tags.get('place')!='square':continue
    if tags.get('layer','0')!='0' or tags.get('tunnel','no')!='no' or tags.get('bridge','no')!='no':continue
    points=[[round(e-2561200,3),round(1204500-n,3)] for e,n in [project.transform(p['lon'],p['lat']) for p in geometry]]
    polygon=Polygon(points)
    if not polygon.is_valid or polygon.area<5:continue
    surface=tags.get('surface','')
    material={'sett':'cobble','cobblestone':'cobble','paving_stones':'paving','asphalt':'asphalt','concrete':'concrete','compacted':'compacted','gravel':'gravel'}.get(surface,'unclassified')
    evidence='OSM surface tag' if surface else 'OSM area geometry only; surface not specified'
    if element['id']==31566423:
        material='cobble';evidence='Material inferred from official Château façade-restoration courtyard photographs; polygon is mapped OSM area'
    polygons.append({'id':element['id'],'name':tags.get('name',''),'points':points,'material':material,'surface':surface,'materialEvidence':evidence,'area':round(polygon.area,2),'tags':tags})
output={'origin':[2561200,1204500,429],'polygons':polygons,'attribution':'© OpenStreetMap contributors','license':'ODbL-1.0','requestedSupplementQuery':QUERY,'sourceCache':source_path.name,'acquired':'2026-12-15','notes':'Actual closed way polygons only; multipolygon relations, non-ground layers, bridges and tunnels excluded. Surface classes are mapped tags except explicitly documented photograph-based courtyard material. Existing geography cache is preferred when the separate surface extract is unavailable; no unreturned supplemental features are implied.'}
(ROOT/'public/data/historic-surfaces.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
print('Exported',len(polygons),'mapped areas:',[(p['id'],p['name'],p['material'],p['area']) for p in polygons])
