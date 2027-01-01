"""Compile an external Overpass response. See docs/traffic-network.md.
© OpenStreetMap contributors, ODbL 1.0. Geometry in local LV95 centimetres.
"""
from collections import Counter
import json
from pathlib import Path
import sys

from pyproj import Transformer

CAR, BIKE, BUS = 1, 2, 4
MODES = {CAR: ('motorcar', 'motor_vehicle', 'vehicle'),
         BIKE: ('bicycle', 'vehicle'), BUS: ('bus', 'psv', 'motor_vehicle', 'vehicle')}
YES = {'yes', 'permissive', 'designated', 'official'}
STREETS = {'motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link',
           'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified',
           'residential', 'living_street', 'service'}
PATHS = {'cycleway', 'footway', 'pedestrian', 'path', 'track'}
SIGNALS = ['traffic_signals', 'stop', 'give_way', 'mini_roundabout']


def access(tags, mode, direction=''):
    for key in (*MODES[mode], 'access'):
        value = tags.get(key + direction, tags.get(key))
        if value:
            return value in YES
    return None


def node_modes(tags):
    result = 0
    for mode in MODES:
        allowed = access(tags, mode)
        if allowed is None:
            allowed = tags.get('barrier') in (None, 'no', 'entrance', 'kerb') or (
                mode == BIKE and tags.get('barrier') in ('bollard', 'cycle_barrier'))
        if allowed:
            result |= mode
    return result


def cycle(tags, forward):
    side = 'right' if forward else 'left'
    value = tags.get('cycleway:' + side, tags.get('cycleway:both', tags.get('cycleway')))
    if value and value.startswith('opposite'):
        return 0 if forward else 5 if value == 'opposite' else 2 if value == 'opposite_track' else 1
    if not forward and tags.get('oneway') == 'yes' and 'cycleway:left' not in tags:
        return 0
    return {'lane': 1, 'track': 2, 'share_busway': 3, 'shared_lane': 4, 'yes': 4}.get(value, 0)


def direction(tags, forward):
    kind = tags['highway']
    suffix = ':forward' if forward else ':backward'
    one = tags.get('oneway', 'yes' if tags.get('junction') == 'roundabout' or kind == 'motorway' else 'no')
    result = 0
    for mode, keys in MODES.items():
        if kind in PATHS and not (mode == BIKE and kind == 'cycleway'):
            # Generic pedestrian access is not permission to drive or ride.
            if not any(tags.get(k + suffix, tags.get(k)) in YES for k in keys[:-1]):
                continue
        if mode == BIKE and (kind.startswith('motorway') or tags.get('motorroad') == 'yes'):
            continue
        if access(tags, mode, suffix) is False:
            continue
        override = next((tags['oneway:' + k] for k in keys if 'oneway:' + k in tags), None)
        if mode == BIKE and not override and (
                any(tags.get(k, '').startswith('opposite') for k in ('cycleway', 'cycleway:left', 'cycleway:right'))
                or tags.get('cycleway:left:oneway') == '-1'):
            override = 'no'
        if (override or one) in ('no', 'false', '0', *(['yes', 'true', '1'] if forward else ['-1'])):
            result |= mode
    lanes = int(tags.get('lanes' + suffix, 0))
    if not lanes and 'lanes' in tags:
        lanes = int(tags['lanes']) if one != 'no' else max(1, int(tags['lanes']) // 2)
    bus_lanes = tags.get('bus:lanes' + suffix, tags.get('psv:lanes' + suffix))
    if bus_lanes is None and (forward or one == 'no'):
        bus_lanes = tags.get('bus:lanes', tags.get('psv:lanes', ''))
    bus_mask = sum(1 << i for i, value in enumerate((bus_lanes or '').split('|')) if value == 'designated')
    return result, lanes, cycle(tags, forward), bus_mask


def compile_network(data):
    if data.get('remark'):
        raise ValueError(data['remark'])
    elements = sorted(data['elements'], key=lambda e: e['id'])
    project = Transformer.from_crs(4326, 2056, always_xy=True)
    coords, permissions, signals = {}, {}, {}
    for e in elements:
        if e['type'] != 'node':
            continue
        key, tags = e['id'], e.get('tags', {})
        x, y = project.transform(e['lon'], e['lat'])
        coords[key] = round((x - 2561200) * 100), round((1204500 - y) * 100)
        permissions[key] = node_modes(tags)
        if tags.get('highway') in SIGNALS:
            signals[key] = tags['highway']
    candidates, counts, excluded = {}, Counter(), Counter()
    for e in elements:
        if e['type'] != 'way':
            continue
        tags = e['tags']
        if tags['highway'] not in STREETS | PATHS or tags.get('area') == 'yes':
            excluded['other class or area'] += 1
            continue
        if tags.get('service') in ('driveway', 'parking_aisle', 'drive-through', 'parking', 'emergency_access'):
            excluded['service subtype'] += 1
            continue
        f, b = direction(tags, True), direction(tags, False)
        if not (f[0] or b[0]):
            excluded['access or no positive path permission'] += 1
            continue
        candidates[e['id']] = (tags, e['nodes'], f, b)
        counts.update(e['nodes'])

    nodes, index, ways = [], {}, []
    def junction(key):
        if key not in index:
            index[key] = len(nodes)
            nodes.append([*coords[key], signals.get(key, '')])
        return index[key]

    def inside(key):
        x, z = coords[key]
        return abs(x) <= 299000 and abs(z) <= 249000

    relations = [e for e in elements if e['type'] == 'relation']
    via = {m['ref'] for e in relations for m in e['members'] if m['role'] == 'via' and m['type'] == 'node'}
    retained = set()
    for key, (tags, ids, f, b) in candidates.items():
        sections = []
        start = 0
        for i, end in enumerate(ids[1:], 1):
            if not inside(end) or not inside(ids[i-1]):
                start = i
                continue
            if (i < len(ids)-1 and counts[end] == 1 and end not in signals and end not in via
                    and permissions[end] == 7 and inside(ids[i+1])):
                continue
            first = ids[start]
            mask = permissions[first] & permissions[end]
            if mask & (f[0] | b[0]):
                section = [junction(first), junction(end), mask]
                x, z = coords[first]
                for mid in ids[start+1:i]:
                    u, v = coords[mid]
                    section.extend([u-x, v-z])
                    x, z = u, v
                sections.append(section)
            start = i
        if sections:
            retained.add(key)
            ways.append([key, tags['highway'], *f, *b, int(tags.get('layer', 0)),
                         tags.get('bridge', ''), tags.get('tunnel', ''),
                         int(tags.get('junction') == 'roundabout'), sections])
        else:
            excluded['boundary or node access'] += 1

    turns = []
    for e in relations:
        members = {m['role']: m for m in e['members']}
        tags = e['tags']
        if set(members) != {'from', 'via', 'to'}:
            print('Incomplete relation', e['id'])
            continue
        a, mid, b = (members[k]['ref'] for k in ('from', 'via', 'to'))
        if a == b and tags['restriction'] == 'no_u_turn':
            continue  # Immediate reversal is always disallowed.
        mask = 7 & ~(BUS if 'bus' in tags.get('except', '').split(';') else 0)
        only = int(tags['restriction'].startswith('only_'))
        if members['via']['type'] == 'way':
            # The sole via-way relation is a mandatory turn over one short link.
            assert only and {a, mid, b} <= retained
            path = candidates[mid][1]
            start, end = path[0], path[-1]
            assert start in candidates[a][1] and end in candidates[b][1]
            assert not any(key in index for key in path[1:-1])
            turns.extend([[a, junction(start), mid, mask, only, 0], [mid, junction(end), b, mask, only, a]])
        elif a in retained and mid in index and (only or b in retained):
            turns.append([a, index[mid], b, mask, only, 0])
        else:
            print('Outside retained graph', e['id'])
    print(len(ways), 'ways', len(nodes), 'nodes', len(turns), 'turn rules', dict(excluded))
    return dict(nodes=nodes, ways=ways, turns=turns)


if __name__ == '__main__':
    graph = compile_network(json.loads(Path(sys.argv[1]).read_bytes()))
    target = Path(__file__).resolve().parents[1] / 'public/data/traffic-network.json'
    target.write_text('{'+',\n'.join('"' + key + '":[\n' + ',\n'.join(
        json.dumps(row, separators=(',', ':')) for row in rows) + '\n]' for key, rows in graph.items())+'}\n')
