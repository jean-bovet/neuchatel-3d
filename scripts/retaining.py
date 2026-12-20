"""Print clipped OSM wall axes in local decimetres (pyproj 3.8, Shapely 2.2).

Input: public OpenStreetMap extract, © OpenStreetMap contributors, ODbL.
2026-12-20, overpass.osm.ch/api/interpreter, base 119322:
[out:json][timeout:25];(way["barrier"="retaining_wall"](46.967,6.888,47.014,6.969);way["man_made"="embankment"](46.967,6.888,47.014,6.969););out geom;
Keep the raw response outside the repo. Run from project root with
python scripts/retaining.py < response.json
"""
import json
import sys
from pyproj import Transformer
from shapely import LineString, Point, box, get_parts, STRtree, union_all

def read(name):
    with open('public/data/'+name+'.json') as source:
        return json.load(source)

project = Transformer.from_crs(4326, 2056, always_xy=True)
def local(node):
    x, y = project.transform(node['lon'], node['lat'])
    return x-2561200, 1204500-y

city = read('geography')
avoid = [box(-640,-345,705,650)]  # custom core and harbour
for name in ('hill','serrieres','bellevaux','roulant','vauseyon'):
    t = read(name)
    x, z = t['minX'], t['minZ']
    avoid.append(box(x,z,x+t['width'],z+t['depth']).buffer(4))
for road in city['roads']:
    kind = road['kind']
    radius = (1.7 if kind in ('steps','path','footway','cycleway','pedestrian')
              else 3 if kind in ('service','track') else 5.6)
    if len(road['points'])>1:
        avoid.append(LineString(road['points']).buffer(radius))
avoid.extend(LineString(r).buffer(3) for r in city['rails'] if len(r)>1)
trees = read('vegetation')
trunks = trees['trees'] + [r for r in trees['survey'] if len(r)==4]
index = STRtree(avoid + [Point(x,z).buffer(.8) for x,z,*_ in trunks])
for way in json.load(sys.stdin)['elements']:
    if way['id'] == 1178747450:
        continue  # station forecourt has its own graded paving
    if way['tags'].get('barrier') != 'retaining_wall':
        continue  # a mapped earth bank alone does not imply masonry
    line = LineString(list(map(local,way['geometry'])))
    clipped = line.intersection(box(-2986,-2486,2986,2486))
    free = clipped.difference(union_all(index.geometries.take(index.query(line))))
    for part in get_parts(free):
        if part.length >= 5:
            print(json.dumps([way['id'],*[round(v*10) for xy in part.simplify(.15).coords for v in xy]],separators=(',',':'))+',')
