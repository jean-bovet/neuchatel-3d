"""Offline swissTLM3D 2026-02 check (© swisstopo). See docs/sources.md.
Usage: python scripts/audit-tlm.py EXTRACTED_SHP_DIR OUTPUT_DIR
Requires pyshp 3.2.0 in addition to scripts/requirements.txt.
"""
import csv
import json
from collections import Counter
from math import atan2, degrees
from pathlib import Path
import sys

import shapefile
from shapely import LineString, Point, STRtree, box

source, out = map(Path, sys.argv[1:])
assert not out.resolve().is_relative_to(Path.cwd().resolve())
out.mkdir(exist_ok=True)
city = json.loads(Path('public/data/geography.json').read_text())
assert city['origin'] == [2561200, 1204500, 429]
bounds = box(-2990, -2490, 2990, 2490)


def extract():
    for layer in ['STRASSE', 'EISENBAHN', 'UEBRIGE_BAHN']:
        path, = source.rglob('*TLM_' + layer + '.shp')
        with shapefile.Reader(str(path)) as reader:
            print(layer, len(reader))
            for row in reader.iterShapeRecords(bbox=(2558210, 1202010, 2564190, 1206990)):
                r, s = row.record.as_dict(), row.shape
                assert len(s.parts) == 1
                points = [(round(x - 2561200, 2), round(1204500 - y, 2), round(z, 2))
                          for (x, y), z in zip(s.points, s.z)]
                if bounds.intersects(LineString(points)):
                    yield [layer, r['UUID'], r['OBJEKTART'], r.get('KUNSTBAUTE', ''),
                           r['STUFE'], r.get('STRNAME') or r['NAME'], points]


cache = out / 'city.json'
if not cache.exists():
    cache.write_text(json.dumps(list(extract()), separators=(',', ':')))
rows = json.loads(cache.read_text())
print(Counter((r[0], r[3], r[4]) for r in rows))

lines = [LineString(r[-1]) for r in rows]
tree = STRtree(lines)
ways = city['roads'] + city['railFeatures']
axes = [LineString(w['points']) for w in ways]
mapped = STRtree(axes)


def bearing(line, d):
    a = line.interpolate(max(0, d - 2))
    b = line.interpolate(d + 2)
    return degrees(atan2(b.y - a.y, b.x - a.x))


def near(index, line, d, radius):
    p = line.interpolate(d)
    angle = bearing(line, d)
    for i in index.query(p, predicate='dwithin', distance=radius):
        other = index.geometries[i]
        along = other.project(p)
        turn = abs((bearing(other, along) - angle + 90) % 180 - 90)
        if turn <= 20:
            yield i, round(other.distance(p), 2), round(turn, 1), other.interpolate(along)


def level(w):
    if w['bridge'] not in ('', 'no'):
        return 1
    if w['tunnel'] not in ('', 'no'):
        return -1
    return int(w['layer'] or 0)


def inventory():
    with (out / 'roads.csv').open() as f:
        treatment = {int(r['id']): r['treatment'] for r in csv.DictReader(f)}
    yield ['uuid', 'layer', 'structure', 'level', 'name', 'x', 'z', 'compatible ways', 'other levels', 'coverage']
    for line, (layer, uid, kind, structure, step, name, _) in zip(lines, rows):
        if step == '0' and structure in ('Keine', 'k_W', 'Treppe'):
            continue
        matches = [set(), set()]
        # A gallery may have STUFE zero. Never treat it as open ground.
        sign = -1 if structure == 'Galerie' else int(step)
        for n in range(int(line.length / 5) + 1):
            d = line.length * (n + .5) / (int(line.length / 5) + 1)
            if not bounds.covers(line.interpolate(d)):
                continue
            for i, gap, turn, _ in near(mapped, line, d, 6):
                if (layer == 'STRASSE') != (i < len(city['roads'])):
                    continue
                w = ways[i]
                same = sign * level(w) > 0 or sign == level(w) == 0
                matches[int(not same)].add(w['id'])
        mid = line.interpolate(.5, normalized=True)
        coverage = [treatment[i] if layer == 'STRASSE' else 'Rail' for i in sorted(matches[0])]
        yield [uid, layer, structure, step, name, round(mid.x), round(mid.y),
               *[' '.join(map(str, sorted(m))) for m in matches], '|'.join(coverage)]


def crossings():
    yield ['road', 'rail', 'street', 'x', 'z', 'road LN02', 'rail LN02', 'rail minus road']
    for line, row in zip(lines, rows):
        if row[0] != 'EISENBAHN':
            continue
        for i in tree.query(line, predicate='intersects'):
            if rows[i][0] != 'STRASSE':
                continue
            road = lines[i]
            for p in getattr(hit := line.intersection(road), 'geoms', [hit]):
                if isinstance(p, Point) and bounds.covers(p):
                    # GEOS intersection Z can average the two storeys.
                    a = road.interpolate(road.project(p)).z
                    b = line.interpolate(line.project(p)).z
                    yield [rows[i][1], row[1], rows[i][5], round(p.x), round(p.y),
                           round(a, 2), round(b, 2), round(b-a, 2)]


def grades():
    yield ['way', 'street', 'x', 'z', 'model', 'tlm', 'difference', 'gap', 'angle', 'uuid', 'alternatives']
    for w, axis in zip(city['roads'], axes):
        if level(w):
            continue
        for start, *steps in w.get('grade', []):
            h = 4290
            for j, delta in enumerate(steps):
                h += delta
                # A few profiles begin before the trimmed OSM polyline.
                # Negative shapely distances wrap around to the other end.
                d = min(start + 10*j, axis.length)
                if d < 0:
                    continue
                choices = sorted((gap, turn, rows[i][1], q.z)
                                 for i, gap, turn, q in near(tree, axis, d, 3)
                                 if rows[i][0] == 'STRASSE' and rows[i][3] == 'Keine' and rows[i][4] == '0')
                if choices:
                    gap, turn, uid, z = choices[0]
                    p = axis.interpolate(d)
                    yield [w['id'], w['name'], round(p.x, 2), round(p.y, 2), h/10,
                           round(z, 2), round(z-h/10, 2), gap, turn, uid, len(choices)-1]


for report in inventory, crossings, grades:
    with (out / (report.__name__ + '.csv')).open('w', newline='') as f:
        csv.writer(f).writerows(report())
