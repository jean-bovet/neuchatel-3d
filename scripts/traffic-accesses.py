"""Add the places where vehicles leave and join the streets: driveways,
parking aisles and garage entrances. See docs/traffic-network.md.
© OpenStreetMap contributors, ODbL 1.0. Geometry in local LV95 centimetres.
"""
from collections import Counter
import json
from math import hypot
from pathlib import Path
import sys

from pyproj import Transformer
from shapely.geometry import Point, Polygon

DRIVE, PARKING, GARAGE = 0, 1, 2
# Who may use an access, and which way: out onto the street, in from it.
CARS, BICYCLES, OUT, IN = 1, 2, 4, 8
# A stub is the first metres of the mapped access, from the street inwards.
LONGEST, SHORTEST = 1200, 400


def sections_of(graph):
    """Absolute points of every section of every way of the compiled graph."""
    ways = {}
    for way in graph['ways']:
        lines = []
        for start, end, _mask, *offsets in way[14]:
            x, z = graph['nodes'][start][:2]
            line = [(x, z)]
            for i in range(0, len(offsets), 2):
                x, z = x + offsets[i], z + offsets[i + 1]
                line.append((x, z))
            line.append(tuple(graph['nodes'][end][:2]))
            lines.append(line)
        ways[way[0]] = lines
    return ways


def off_line(point, line):
    """Centimetres from a point to a polyline."""
    best = float('inf')
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        dx, dz = bx - ax, bz - az
        t = max(0, min(1, ((point[0] - ax) * dx + (point[1] - az) * dz) / (dx * dx + dz * dz or 1)))
        best = min(best, hypot(point[0] - ax - t * dx, point[1] - az - t * dz))
    return best


def stub(points):
    """The polyline cut at LONGEST, as the first point and deltas."""
    out, length = [*points[0]], 0
    for (ax, az), (bx, bz) in zip(points, points[1:]):
        step = hypot(bx - ax, bz - az)
        if not step:
            continue
        t = min(1, (LONGEST - length) / step)
        out.extend([round((bx - ax) * t), round((bz - az) * t)])
        length += step * t
        if t < 1:
            break
    return out, length


def allowed(tags):
    """The vehicles a way is open to. Private is open: to those who live there."""
    def open_to(*keys):
        return next((tags[k] for k in keys if k in tags), 'yes') != 'no'
    return CARS * open_to('motorcar', 'motor_vehicle', 'vehicle') | BICYCLES * open_to('bicycle', 'vehicle')


def compile_accesses(graph, data):
    if data.get('remark'):
        raise ValueError(data['remark'])
    # The query returns a way once for each statement that selects it.
    elements = sorted({(e['type'], e['id']): e for e in data['elements']}.values(),
                      key=lambda e: (e['type'], e['id']))
    project = Transformer.from_crs(4326, 2056, always_xy=True)
    coords, entrances = {}, set()
    for e in elements:
        if e['type'] != 'node':
            continue
        x, y = project.transform(e['lon'], e['lat'])
        coords[e['id']] = round((x - 2561200) * 100), round((1204500 - y) * 100)
        if e.get('tags', {}).get('amenity') == 'parking_entrance':
            entrances.add(e['id'])
    streets = sections_of(graph)
    on_street, parkings, accesses = {}, [], []
    for e in elements:
        if e['type'] != 'way':
            continue
        tags = e.get('tags', {})
        nodes = [n for n in e['nodes'] if n in coords]
        if tags.get('amenity') == 'parking':
            if len(nodes) > 3 and nodes[0] == nodes[-1]:
                area = Polygon([coords[n] for n in nodes])
                if area.is_valid and area.area:
                    parkings.append((e['id'], area, tags))
        elif tags.get('highway') == 'service' and tags.get('service') in ('driveway', 'parking_aisle'):
            accesses.append((e['id'], nodes, tags))
        if e['id'] in streets:
            for n in nodes:
                on_street.setdefault(n, []).append(e['id'])

    rows, skipped, shares = [], Counter(), Counter()
    for key, nodes, tags in accesses:
        users = allowed(tags)
        if tags.get('access') == 'no' or not users or len(nodes) < 2:
            skipped['closed'] += 1
            continue
        # A one-way access is driven in the order of its points, or against it.
        # The spellings are those of scripts/traffic-network.py.
        oneway = {'yes': 1, 'true': 1, '1': 1, '-1': -1}.get(tags.get('oneway'), 0)
        lot = next((p for p in parkings if any(p[1].covers(Point(coords[n])) for n in nodes)), None)
        if any(n in entrances for n in nodes) or tags.get('tunnel') in ('yes', 'building_passage'):
            kind, weight = GARAGE, 30
        elif lot:
            capacity = lot[2].get('capacity', '')
            kind, weight = PARKING, int(capacity) if capacity.isdigit() else max(4, round(lot[1].area / 250000))
        elif tags.get('service') == 'parking_aisle':
            kind, weight = PARKING, 8
        else:
            kind, weight = DRIVE, 1
        found = short = False
        for i, n in enumerate(nodes):
            # The node must lie on a street section that the graph kept.
            way = next((w for w in on_street.get(n, ()) if any(off_line(coords[n], s) < 50 for s in streets[w])), None)
            if way is None:
                continue
            # An access that crosses the street has an arm on each side. The
            # arm after the node is driven inwards in the order of the
            # points, the arm before it against that order.
            for arm, order in ((nodes[i:], 1), (nodes[:i + 1][::-1], -1)):
                if len(arm) < 2:
                    continue
                shape, length = stub([coords[m] for m in arm])
                if length < SHORTEST:
                    short = True
                    continue
                found = True
                share = (kind, lot[0] if lot else key)
                shares[share] += 1
                inwards = oneway * order
                flow = IN if inwards > 0 else OUT if inwards < 0 else IN | OUT
                rows.append((share, [way, kind, min(200, weight), users | flow, *shape]))
        if not found:
            # Each access skipped counts once.
            skipped['shorter than 4 m' if short else 'not on a kept street'] += 1
    # A car park reached by several aisles counts once in all.
    result = sorted([way, kind, max(1, round(weight / shares[share])), *rest]
                    for share, (way, kind, weight, *rest) in rows)
    print(len(result), 'accesses', dict(Counter(('drive', 'parking', 'garage')[r[1]] for r in result)),
          'skipped', dict(skipped), 'base', data.get('osm3s', {}).get('timestamp_osm_base'))
    return result


if __name__ == '__main__':
    target = Path(__file__).resolve().parents[1] / 'public/data/traffic-network.json'
    graph = json.loads(target.read_bytes())
    graph['accesses'] = compile_accesses(graph, json.loads(Path(sys.argv[1]).read_bytes()))
    target.write_text('{'+',\n'.join('"' + key + '":[\n' + ',\n'.join(
        json.dumps(row, separators=(',', ':')) for row in rows) + '\n]' for key, rows in graph.items())+'}\n')
