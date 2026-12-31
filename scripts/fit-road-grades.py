"""Print candidate changes without editing files. Use the preceding milestone.

python scripts/fit-road-grades.py /path/to/2m/tiles [--core] [--smooth] WAY_ID ...
python scripts/fit-road-grades.py --covered /path/to/city.json WAY_ID ...
Inspect neighbouring streets, entrances and banks before accepting a fit.
"""
import argparse
import json
from pathlib import Path
import sys

import numpy as np
import rasterio

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('tiles', type=Path)
parser.add_argument('--covered', action='store_true', help='Use reviewed gallery axes from audit-tlm.py')
parser.add_argument('--smooth', action='store_true')
parser.add_argument('--core', action='store_true')
parser.add_argument('--rim', action='store_true', help='Print surveyed centre heights in point order')
parser.add_argument('--max-rise', type=float, help='Limit raised points in metres, to keep walls and windows clear')
parser.add_argument('ways', nargs='+', type=int)
args = parser.parse_args()
city = json.loads(Path('public/data/geography.json').read_text())
grid = (json.loads(Path('public/data/terrain-core.json').read_text()) if args.core else city)['terrain']
spacing = grid['resolution']
assert city['origin'] == [2561200, 1204500, 429] and spacing == (4 if args.core else 20)
heights = np.array(grid['heights'])
smooth = args.smooth
ids = set(args.ways)
roads = [r for r in city['roads'] if r['id'] in ids]
assert ids and len(roads) == len(ids)
tiles = {}


if args.covered:
    from shapely import LineString, Point

    if args.core or args.smooth or args.rim or args.max_rise is not None:
        parser.error('Covered profiles are independent of the terrain grid')
    # Only these specific OSM / swissTLM3D pairs have been checked. The
    # negative layer numbers in the two products do not agree in magnitude.
    galleries = {
        317253539: ('{DE1A5C8F-770F-4DF4-B903-2CBC17466C2D}', '8m Strasse', 2),
        1311531852: ('{797AAFC4-BD62-47C3-9034-130C4835B5D2}', 'Autobahn', 5),
    }
    records = {r[1]: r for r in json.loads(args.tiles.read_text())}
    result = {}
    for road in roads:
        if road['id'] not in galleries or road['tunnel'] != 'yes' or road['layer'] != '-1':
            parser.error(f"No reviewed gallery for {road['id']}")
        uid, kind, limit = galleries[road['id']]
        layer, _, feature, structure, level, _, points = records[uid]
        if (layer, feature, structure, level) != ('STRASSE', kind, 'Galerie', '-2'):
            parser.error(f'Unexpected structure for {uid}')
        line = LineString(points)
        axis = LineString(road['points'])
        samples = list(road['points'])
        if road['id'] == 317253539:
            # East daylight transition in the lining, close to the low point.
            samples.insert(1, list(axis.interpolate(axis.project(Point(-1860, 1001.85))).coords[0]))
        profile = []
        for x, z in samples:
            p = Point(x, z)
            q = line.interpolate(line.project(p))
            if p.distance(q) > limit or not 420 < q.z < 1150:
                parser.error(f'Check alignment and heights of {uid}')
            profile.append([round(x, 2), round(z, 2), round(q.z - 429, 2)])
        result[road['id']] = profile
    print(json.dumps(result))
    sys.exit()


def survey(x, z):
    east, north = 2561200 + x, 1204500 - z
    key = f'_{int(east // 1000)}-{int(north // 1000)}_'
    if key not in tiles:
        asset = next(name for name in grid['assets'] if key in name)
        with rasterio.open(args.tiles / asset) as src:
            assert src.crs.to_epsg() == 2056 and src.res == (2, 2)
            tiles[key] = src.read(1)
    h = tiles[key][499 - int((north % 1000) // 2), int((east % 1000) // 2)]
    assert 420 < h < 1150
    return float(h)


def road_height(road, i):
    p = road['points']
    x, z = p[i]
    # At Évole, sample just outside the cutting. The deck extends to
    # the first level section of the custom sheet on the eastern side.
    if road['id'] == 1426896587 and i == len(p) - 1:
        x, z = -563.52, 108.16
    if road['id'] == 43141412 and i == 0:
        x, z = -551, 96.76
    # The fifth Belleroche point is on the steep uphill edge.
    if road['id'] == 386334774 and i == 4:
        x, z = 1171.4, -1000.83
    # The upper lane on Edmond-de-Reynier borders a lower courtyard.
    # Sample 2 m to the right at the wall, away from the vertical face.
    if road['id'] == 39350387 and i in (7, 8):
        dx, dz = np.subtract(p[i+1], p[i-1])
        scale = 2 / np.hypot(dx, dz)
        x, z = x - dz * scale, z + dx * scale
    # Tie the survey to the modelled Tivoli slab. Allow for the road
    # surface offset and ease down to the adjoining district at Farel.
    if road['id'] == 157637741 and i >= len(p) - 3:
        return [27.85, 27.55, 27.33][i - len(p) + 3]
    if road['id'] == 40704990:
        return [27.25, 27.33][i]
    if road['id'] == 32795606:
        if i == 0:
            return 11.98
        # Ease onto the edge of the valley inset, 0.2 m above the survey.
        if i == 2:
            return 26.8
        if i == len(p) - 1:
            return 27.31
    return round(survey(x, z) - city['origin'][2], 2)


if args.rim:
    assert all(not r['bridge'] and not r['tunnel'] for r in roads)
    print(json.dumps({r['id']: [road_height(r, i) for i in range(len(r['points']))]
                      for r in roads}))
    sys.exit()


def weights(x, z):
    # Same triangle diagonal as the renderer.
    i, a = divmod((x - grid['minX']) / spacing, 1)
    j, b = divmod((z - grid['minZ']) / spacing, 1)
    n = grid['columns']
    k = int(j * n + i)
    assert 0 <= i < n - 1 and 0 <= j < grid['rows'] - 1
    if a + b <= 1:
        return {k: 1-a-b, k+1: a, k+n: b}
    return {k+n+1: a+b-1, k+1: 1-b, k+n: 1-a}


def inside(c):
    return (grid['minX'] + 3 < c[0] < grid['minX'] + grid['width'] - 3 and
            grid['minZ'] + 3 < c[1] < grid['minZ'] + grid['depth'] - 3)


samples = []
centres = []
normals = []
for road in roads:
    assert not road['bridge'] and not road['tunnel']
    p = np.array(road['points'])
    for start, delta in zip(p, np.diff(p, axis=0)):
        length = np.linalg.norm(delta)
        if length < .1:
            continue
        normal = np.array([-delta[1], delta[0]]) / length
        n = int(np.ceil(length / 2))
        for j in range(n):
            c = start + delta * ((j + .5) / n)
            if not inside(c):
                continue
            # Farther along, the valley inset and the Tivoli abutment set
            # the grade. Fit only the open slopes on either side.
            if (road['id'] == 157637741 and c[1] > 772 or
                    road['id'] == 32795606 and c[0] < -1910):
                continue
            centres.append(c)
            normals.append(normal)
            h = np.median([survey(*(c + s * normal)) for s in (-1.5, 0, 1.5)])
            samples.append(([weights(*(c + s * normal)) for s in (-2.5, 0, 2.5)], h))

keys = sorted({i for section, _ in samples for row in section for i in row})
# The separate 4 m centre has priority. Leave its boundary untouched.
if args.core:
    keys = [i for i in keys if 0 < i % grid['columns'] < grid['columns'] - 1
            and 0 < i // grid['columns'] < grid['rows'] - 1]
else:
    keys = [i for i in keys if not (
        -1010 <= grid['minX'] + i % grid['columns'] * 20 <= 1030 and
        -1010 <= grid['minZ'] + i // grid['columns'] * 20 <= 630)]
assert keys, 'No samples in the selected grid'
assert not any(grid['waterMask'][i] for i in keys)
matrix = np.array([[row.get(i, 0) for i in keys] for section, _ in samples for row in section])
target = np.repeat([h for _, h in samples], 3)
prior = heights[keys]
original = np.array([sum(heights[i] * w for i, w in row.items())
                     for section, _ in samples for row in section])
# Penalise displacement. Fit the two road edges symmetrically.
a = np.einsum('ij,ik->jk', matrix, matrix) + np.eye(len(keys)) * .045
# Discourage moving adjacent surfaces, especially their transverse slopes.
indices = {k: i for i, k in enumerate(keys)}
centres = np.array(centres)
points = np.concatenate([r['points'] for r in roads])
low, high = points.min(axis=0) - 40, points.max(axis=0) + 40
for road in city['roads']:
    if road['id'] in ids or road.get('bridge') or road.get('tunnel'):
        continue
    p = np.array(road['points'])
    if (p.max(axis=0) < low).any() or (p.min(axis=0) > high).any():
        continue
    for start, delta in zip(p, np.diff(p, axis=0)):
        length = np.linalg.norm(delta)
        if length < .1:
            continue
        normal = np.array([-delta[1], delta[0]]) / length
        n = int(np.ceil(length / 3))
        for j in range(n):
            c = start + delta * ((j + .5) / n)
            if (c < low).any() or (c > high).any() or not inside(c):
                continue
            # A sidewalk alongside the carriageway should share the new grade.
            if road['kind'] in ('footway', 'cycleway', 'path') and np.min(
                    np.sum((centres - c)**2, axis=1)) < 8**2:
                continue
            pair = np.zeros((2, len(keys)))
            for row, s in zip(pair, (-2.5, 2.5)):
                for k, w in weights(*(c + s * normal)).items():
                    if k in indices:
                        row[indices[k]] = w
            if pair.any():
                slope = pair[0] - pair[1]
                strength = 100 if road.get('name') else 1
                nonzero = np.flatnonzero(pair.any(axis=0))
                local = pair[:, nonzero]
                slope = slope[nonzero]
                a[np.ix_(nonzero, nonzero)] += strength * (
                    .3 * np.einsum('ij,ik->jk', local, local) + 4 * np.outer(slope, slope))
rhs = np.einsum('ij,i->j', matrix, target - original)
# Limit new kinks along the centreline. Omit gaps between separate ways.
distances = np.linalg.norm(np.diff(centres, axis=0), axis=1)
along = np.diff(matrix[1::3], axis=0)[distances <= 2.1]
if smooth:
    a += 14 * np.einsum('ij,ik->jk', along, along)
if args.core:
    # Avoid sudden changes in cross slope along either kerb.
    centre = matrix[1::3]
    # A steep bank can pierce the straight strip from kerb to crown.
    # Keep the adjacent terrain triangles close to the local road plane.
    for ((left, mid, right), _), c, normal in zip(samples, centres, normals):
        for edge, s in ((left, -1.25), (right, 1.25)):
            halfway = weights(*(c + s * normal))
            stencil = {k: halfway.get(k, 0) - (edge.get(k, 0) + mid.get(k, 0)) / 2
                       for k in set(mid) | set(edge) | set(halfway)}
            error = sum(w * heights[k] for k, w in stencil.items())
            ix = [indices[k] for k in stencil if k in indices]
            vec = np.array([stencil[k] for k in stencil if k in indices])
            a[np.ix_(ix, ix)] += 14 * np.outer(vec, vec)
            rhs[ix] -= 14 * vec * error
    a += 8 * np.einsum('ij,ik->jk', centre, centre)
    a += 55 * np.einsum('ij,ik->jk', along, along)
    for offset in (0, 2):
        kerb = np.diff(matrix[offset::3], axis=0)[distances <= 2.1]
        a += 5 * np.einsum('ij,ik->jk', kerb, kerb)
    a += np.eye(len(keys)) * .18
step = np.linalg.solve(a, rhs)
limit = 1.25 if args.core else 5
rise = limit if args.max_rise is None else min(limit, args.max_rise)
fixed = np.zeros(len(step), dtype=bool)
while smooth and np.max(excess := np.maximum(step - rise, -limit - step)) > 1e-9:
    i = np.argmax(excess)
    fixed[i] = True
    step[i] = rise if step[i] > 0 else -limit
    free = ~fixed
    residual = rhs[free] - np.einsum('ij,j->i', a[free][:, fixed], step[fixed])
    step[free] = np.linalg.solve(a[free][:, free], residual)
assert np.isfinite(step).all()
result = np.round(prior + np.clip(step, -limit, rise), 2)
if not args.core:
    result = result.astype('float32').astype(float)
for name, surface in [('before', prior), ('after', result)]:
    profile = (original + np.einsum('ij,j->i', matrix, surface - prior)).reshape(-1, 3)
    error = np.abs(profile[:, 1] - target[::3])
    bank = np.abs(profile[:, 0] - profile[:, 2]) / 5
    print(f'{name}: median centre error {np.median(error):.2f} m, '
          f'95th percentile crossfall {np.percentile(bank, 95):.1%}', file=sys.stderr)
print(json.dumps({i: float(h) for i, h in zip(keys, result) if h != heights[i]}))
