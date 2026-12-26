"""Check the whole road extract and print the derived TypeScript crossing table.

Run with a local Overpass JSON response as the argument. Keep this input outside
the site. Query on overpass.osm.ch, 2026-12-20, © OpenStreetMap contributors.
[out:json];(node[highway=crossing](46.975,6.89,47.02,6.97);
way[footway=crossing](46.975,6.89,47.02,6.97););out body;
"""
import collections
import json
import math
from pathlib import Path
import sys
from pyproj import Transformer

root = Path(__file__).resolve().parents[1]
roads = {r['id']: r for r in json.loads((root/'public/data/geography.json').read_text())['roads']}
elements = json.loads(Path(sys.argv[1]).read_text())['elements']
nodes = {e['id']: e for e in elements if e['type'] == 'node'}
ways = [e for e in elements if e['type'] == 'way']
paths = {n: w for w in ways for n in w['nodes'] if n in nodes}
project = Transformer.from_crs(4326, 2056, always_xy=True)

# Preserve custom street canvases, including split islands under one stripe
# group, the Maillefer junction and the four Port-Roulant roundabout arms.
existing = {
    286911083,286912543,292812270,415651491,417674798,417676043,417676047,
    417796980,417796981,417796982,417796983,417796986,417796997,417796998,
    417797000,423833225,423833229,423833236,423833237,423833247,479319643,
    558599457,559340679,559824140,585140904,3775718786,3775731677,5903929606,
    7319628889,7319628890,7319628891,8078932509,8781435890,8899216400,
    9162521192,9197580489,10770438011,12168991059,
    285588880,10847127695,10847132513,10847132514,568342345,
    1989148,539911000,539911006,539911008,4698120158,631505847,631505848,631505850,
    309276965,416076745  # station ramp, gare.ts
}

# Bars measured on the swisstopo SWISSIMAGE orthophoto, where the row derived
# from the centreline was turned more than 12 degrees or more than 1.2 m along
# the road from the painted bars. Place Pury and Place des Halles also take the
# measured length: pury-place.ts lays asphalt under the part beyond the modelled kerb.
surveyed = {
    339400297: [[2438.31,-1955.57,-1.92,-1.56]],
    3515693119: [[2412.36,-1398.37,3.24,-0.81]],
    783307135: [[-308.85,-959.26,1.82,-0.66]],
    363879977: [[674.19,-858.2,-2.6,2.1]],
    297969933: [[-165.0,-531.76,1.62,-1.86]],
    495418751: [[-940.43,-123.55,-2.38,-0.68]],
    631558012: [[-1266.37,-84.13,2.56,-2.15]],
    8949272028: [[-1482.08,7.15,1.34,2.07]],
    610892635: [[-2313.89,164.41,0.47,2.43]],
    421980893: [[-1333.16,208.43,-2.44,-2.28]],
    632756832: [[-1930.18,449.92,2.62,-1.11]],
    523091256: [[-2730.97,594.03,-2.81,0.4]],
    12168990882: [[-1428.79,628.78,2.81,-0.44]],
    5339421923: [[-2471.14,1161.33,1.86,-0.55]],
    # Place des Halles, north-west: west half turned, east half 10.3 m.
    12170967633: [[-35.61,23.26,-1.16,2.6]],
    286911088: [[-25.4,26.8,-1.76,4.84]],
    # Place des Halles, south-west: east half 11 m.
    12170967644: [[-46.0,76.2,-2.41,4.94]],
    # Place Pury bus lane: two halves either side of a small island, square
    # to the quay.
    8783749675: [[15.75,89.8,0,3.0],[23.5,89.3,0,3.5]],
    # Rue de la Place-d'Armes, 12 m, and Rue Pury, 8.5 m.
    248531094: [[88.9,91.0,-5.34,2.26]],
    1787785832: [[84.55,100.4,0,4.25]],
}


def evidence(tags):
    marking, kind = tags.get('crossing:markings'), tags.get('crossing')
    if marking in ('no', 'tactile_paving', 'surface') or kind in ('unmarked', 'informal'):
        return 'no stripes'
    if marking in ('zebra', 'yes') or kind in ('marked', 'zebra'):
        return 'paint'
    return 'unspecified'


widths = dict(primary=3.5, secondary=3.5, tertiary=3, residential=2.63,
              unclassified=2.1, living_street=2.1, service=1.7)
by_point = collections.defaultdict(list)
for road in roads.values():
    if road['kind'] not in widths and not road['kind'].endswith('_link'):
        continue
    if road['tunnel'] not in ('', 'no'):
        continue
    for index, point in enumerate(road['points']):
        by_point[tuple(point)].append((road['id'], index))

table = []
stats = collections.Counter()
locations = []


def add(p):
    if p not in by_point:
        nearest = min(by_point, key=lambda q: math.dist(p, q))
        if math.dist(p, nearest) > 1.5:
            raise ValueError(('check road alignment', p, nearest))
        p = nearest
    # Select the larger carriageway at a split. Widths and angles are
    # estimates from the same centreline classes as the street renderer.
    i, j = max(by_point[p], key=lambda pair: widths.get(roads[pair[0]]['kind'], 2.1))
    road = roads[i]
    pts = road['points']
    a, b = pts[max(0, j-1)], pts[min(len(pts)-1, j+1)]
    length = math.dist(a, b)
    radius = widths.get(road['kind'], 2.1) - .16
    table.append([*p, round((b[0]-a[0])*radius/length, 2), round((b[1]-a[1])*radius/length, 2)])


for key, n in nodes.items():
    e, north = project.transform(n['lon'], n['lat'])
    pos = round(e-2561200, 2), round(1204500-north, 2)
    status = evidence(n['tags'])
    if status == 'unspecified' and key in paths:
        status = evidence(paths[key]['tags'])
    # Yellow bars visible on the swisstopo SWISSIMAGE orthophoto at
    # Oriette, Vauseyon, Mille-Boilles and Saars. The OSM nodes omit
    # crossing:markings. Keep the other unspecified points unpainted.
    if status == 'unspecified' and key in (558599467,4577875371,8069690949,8069690962,12926744611):
        status = 'paint'
    if status == 'paint':
        locations.append(pos)
        if key in existing:
            status = 'custom'
        elif key in (783381213, 12167187155):
            # Both carriageways share a single crosswalk here. Use one
            # continuous set of bars along the crossing footway.
            status = 'paired start'
            table.append([-882.17,-370.12,3.66,-2.18] if key == 783381213
                         else [-1504.77,25.95,5.24,-2.13])
        elif key in (783381647, 12167187156):
            status = 'paired end'
        elif key == 434695020:  # keep paint on the surface side of the portal
            table.append([2353.15,-1703.65,2.41,.53])
        elif key in surveyed:
            status = 'surveyed'
            table.extend(surveyed[key])
        elif key == 248531027:  # follow the elevated station approach
            table.append([597.25,-792.63,3.44,-1.72])
        elif key == 2709313031:  # Edouard-Desor, modelled width 7.29 m
            table.append([954.15,-412.26,1.43,3.17])
        elif key in (4577875371, 8069690949):
            # The same straight footway crosses two diverging lanes.
            table.append([*pos,1.27,2.81])
        else:
            add(pos)
    stats[status] += 1

for w in ways:
    if nodes.keys() & set(w['nodes']) or evidence(w['tags']) != 'paint':
        continue
    points = roads[w['id']]['points']
    # Detached half-crossings at pedestrian refuges usually stop a metre
    # short of the mapped centre. Count them only once.
    if min(math.dist(q, p) for p in points for q in locations) < 3.2:
        stats['refuge or duplicate'] += 1
        continue
    if w['id'] == 948721163:  # Pierre-à-Mazel double roundabout
        stats['custom way'] += 1
        continue
    add(next(tuple(p) for p in points if tuple(p) in by_point))
    stats['additional way'] += 1

assert len({tuple(row[:2]) for row in table}) == len(table)
print(len(by_point), 'road vertices checked.', dict(stats), file=sys.stderr)
print('// Generated by scripts/crossings.py from OpenStreetMap, ODbL 1.0.')
print('// Local east, south, and road tangent scaled by crossing half-span in metres.')
print('export const zebras=[')
for row in sorted(table):
    print(' '+json.dumps(row, separators=(',', ':'))+',')
print('];')
