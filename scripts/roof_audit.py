"""Advisory checks for the packaged survey. See docs/roof-audit.md."""
from collections import Counter, defaultdict
from itertools import combinations
import json
import math
from operator import sub


def triangles(values, span):
    # Recover the integer millimetres written by preprocess-buildings.py.
    start = span['firstVertex'] * 3
    for i in range(start, start + span['vertexCount'] * 3, 9):
        yield tuple(tuple(round(v * 1000) for v in values[j:j+3])
                    for j in (i, i+3, i+6))


def edges(a, b, c):
    return ((a, b), (b, c), (c, a))


def components(boundary):
    """Walk undirected boundaries so one flipped face cannot break a ring."""
    adjacent = defaultdict(list)
    for a, b in boundary:
        adjacent[a].append(b)
        adjacent[b].append(a)
    while adjacent:
        start = next(iter(adjacent))
        pending = [start]
        points = []
        simple = True
        while pending:
            p = pending.pop()
            if p in adjacent:
                neighbors = adjacent.pop(p)
                simple &= len(neighbors) == 2
                points.append(p)
                pending.extend(neighbors)
        yield simple, points


def inside(point, ring):
    # Odd number of crossings on a ray east, in plan.
    x, _, z = point
    odd = False
    for (a, _, b), (c, _, d) in zip(ring, ring[1:] + ring[:1]):
        if (b > z) != (d > z) and x < a + (z-b)*(c-a)/(d-b):
            odd = not odd
    return odd


def patch_boundaries(uses):
    # Compare outlines only within a connected sheet. A dormer or lower
    # terrace inside a larger outline in plan is not a hole in that roof.
    neighbors = defaultdict(set)
    rims = defaultdict(list)
    for edge, faces in uses.items():
        first = faces[0][0]
        if len(faces) == 1:
            rims[first].append(edge)
        for other, _ in faces[1:]:
            neighbors[first].add(other)
            neighbors[other].add(first)
    while rims:
        pending = [next(iter(rims))]
        boundary = []
        while pending:
            face = pending.pop()
            boundary.extend(rims.pop(face, ()))
            pending.extend(neighbors.pop(face, ()))
        yield boundary


def inspect_roof(roofs, walls, counts, report):
    wall_edges = {tuple(sorted(edge)) for face in walls for edge in edges(*face)}
    uses = defaultdict(list)
    seen = {}
    for index, face in enumerate(roofs):
        counts['triangles'] += 1
        a, b, c = face
        u, v, w = map(sub, b, a)
        x, y, z = map(sub, c, a)
        up = w*x - u*z
        twice_area = math.hypot(v*z - w*y, up, u*y - v*x)
        if not twice_area:
            report('confirmed', 'zero_area', face, face=index)
            continue
        # Cyclic rotations preserve orientation. An opposite copy may
        # deliberately provide the underside of a two-sided sheet.
        key = min(face, (b, c, a), (c, a, b))
        if key in seen:
            report('confirmed', 'duplicate', face, face=index, original=seen[key])
            continue
        seen[key] = index
        reverse = (key[0], key[2], key[1])
        if reverse in seen:
            report('review', 'opposite_copy', face, face=index, original=seen[reverse])
            continue
        if twice_area < 200:  # 100 mm²
            report('review', 'tiny', face, face=index, area_mm2=twice_area/2)
        if abs(up) <= 0.05 * twice_area:
            counts['steep'] += 1
        elif up < 0:
            report('review', 'downward', face, face=index, normal_y=up/twice_area)
        for p, q in edges(*face):
            uses[tuple(sorted((p, q)))].append((index, p < q))

    for edge, faces in uses.items():
        if len(faces) == 1:
            counts['boundary_edges'] += 1
        elif len(faces) > 2:
            report('review', 'shared_by_many', edge, faces=[i for i, _ in faces])
        elif faces[0][1] == faces[1][1]:
            report('review', 'same_direction', edge, faces=[i for i, _ in faces])
        else:
            counts['paired'] += 1
    # Look across separate sheets too: a crack can split a roof into two
    # apparently valid exterior outlines. Ignore short tips and thin slivers.
    long_edges = [edge for edge, faces in uses.items() if len(faces) == 1 and math.dist(*edge) >= 100]
    for (a, b), (c, d) in combinations(long_edges, 2):
        if ((math.dist(a, c) <= 10 and math.dist(b, d) <= 10) or
                (math.dist(a, d) <= 10 and math.dist(b, c) <= 10)):
            report('review', 'near_seam', (a, b, c, d))
    for boundary in patch_boundaries(uses):
        inspect_boundary(boundary, wall_edges, counts, report)


def inspect_boundary(boundary, wall_edges, counts, report):
    rings = []
    for simple, points in components(boundary):
        if simple:
            rings.append(points)
        else:
            report('review', 'branched_or_open', points)
    for ring in rings:
        if not any(other is not ring and all(inside(p, other) for p in ring) for other in rings):
            counts['eaves' if wall_edges else 'shelter_rims'] += 1
            continue
        backed = sum(tuple(sorted(edge)) in wall_edges for edge in zip(ring, ring[1:] + ring[:1]))
        if backed == len(ring):
            counts['courtyard_rims'] += 1
        else:
            report('review', 'possible_hole', ring, wall_edges=backed)


def audit(manifest, decoded):
    counts = Counter()
    findings = []
    for building in manifest['buildings']:
        spans = building['meshes']
        if not spans['roofs']['vertexCount']:
            continue
        counts['buildings'] += 1
        if not spans['walls']['vertexCount']:
            counts['shelters'] += 1

        def report(level, kind, points, **details):
            x, y, z = points[0]
            e, n, h = manifest['origin']
            findings.append(dict(level=level, kind=kind, id=building['id'],
                                 ENH=[(e*1000+x)/1000, (n*1000-z)/1000, (h*1000+y)/1000],
                                 xyz_mm=points, **details))

        inspect_roof(triangles(decoded['roofs'], spans['roofs']),
                     triangles(decoded['walls'], spans['walls']), counts, report)
    print('Roof audit (advisory):', dict(counts))
    for level in ('confirmed', 'review'):
        rows = [row for row in findings if row['level'] == level]
        print(level, len(rows), 'findings in', len({row['id'] for row in rows}),
              'buildings', dict(Counter(row['kind'] for row in rows)))
    for row in findings:
        print(json.dumps(row, separators=(',', ':')))
