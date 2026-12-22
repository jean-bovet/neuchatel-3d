"""Print candidate changes without editing files. Use the preceding milestone.

python scripts/fit-road-grades.py /path/to/2m/tiles [--smooth] WAY_ID ...
Inspect neighbouring streets, entrances and banks before accepting a fit.
"""
import json
from pathlib import Path
import sys

import numpy as np
import rasterio

city = json.loads(Path('public/data/geography.json').read_text())
grid = city['terrain']
assert city['origin'] == [2561200, 1204500, 429] and grid['resolution'] == 20
heights = np.array(grid['heights'])
smooth = sys.argv[2] == '--smooth'
ids = set(map(int, sys.argv[3:] if smooth else sys.argv[2:]))
roads = [r for r in city['roads'] if r['id'] in ids]
assert ids and len(roads) == len(ids)
tiles = {}


def survey(x, z):
    east, north = 2561200 + x, 1204500 - z
    key = f'_{int(east // 1000)}-{int(north // 1000)}_'
    if key not in tiles:
        asset = next(name for name in grid['assets'] if key in name)
        with rasterio.open(Path(sys.argv[1]) / asset) as src:
            assert src.crs.to_epsg() == 2056 and src.res == (2, 2)
            tiles[key] = src.read(1)
    h = tiles[key][499 - int((north % 1000) // 2), int((east % 1000) // 2)]
    assert 420 < h < 1150
    return float(h)


def weights(x, z):
    # Same triangle diagonal as the renderer.
    i, a = divmod((x - grid['minX']) / 20, 1)
    j, b = divmod((z - grid['minZ']) / 20, 1)
    n = grid['columns']
    k = int(j * n + i)
    assert 0 <= i < n - 1 and 0 <= j < grid['rows'] - 1
    if a + b <= 1:
        return {k: 1-a-b, k+1: a, k+n: b}
    return {k+n+1: a+b-1, k+1: 1-b, k+n: 1-a}


samples = []
centres = []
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
            centres.append(c)
            h = np.median([survey(*(c + s * normal)) for s in (-1.5, 0, 1.5)])
            samples.append(([weights(*(c + s * normal)) for s in (-2.5, 0, 2.5)], h))

keys = sorted({i for section, _ in samples for row in section for i in row})
# The separate 4 m centre has priority. Leave its boundary untouched.
keys = [i for i in keys if not (
    -1010 <= grid['minX'] + i % grid['columns'] * 20 <= 1030 and
    -1010 <= grid['minZ'] + i // grid['columns'] * 20 <= 630)]
assert keys, 'Use the fine grid for central streets'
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
    if road['id'] in ids or road['bridge'] or road['tunnel']:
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
            if (c < low).any() or (c > high).any() or not (
                    -2987 < c[0] < 2987 and -2487 < c[1] < 2487):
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
                a += strength * (.3 * np.einsum('ij,ik->jk', pair, pair) + 4 * np.outer(slope, slope))
rhs = np.einsum('ij,i->j', matrix, target - original)
# Limit new kinks along the centreline. Omit gaps between separate ways.
distances = np.linalg.norm(np.diff(centres, axis=0), axis=1)
along = np.diff(matrix[1::3], axis=0)[distances <= 2.1]
if smooth:
    a += 14 * np.einsum('ij,ik->jk', along, along)
step = np.linalg.solve(a, rhs)
fixed = np.zeros(len(step), dtype=bool)
while smooth and np.max(np.abs(step)) > 5:
    i = np.argmax(np.abs(step))
    fixed[i] = True
    step[i] = np.sign(step[i]) * 5
    free = ~fixed
    residual = rhs[free] - np.einsum('ij,j->i', a[free][:, fixed], step[fixed])
    step[free] = np.linalg.solve(a[free][:, free], residual)
assert np.isfinite(step).all()
result = np.round(prior + np.clip(step, -5, 5), 2).astype('float32').astype(float)
for name, surface in [('before', prior), ('after', result)]:
    profile = (original + np.einsum('ij,j->i', matrix, surface - prior)).reshape(-1, 3)
    error = np.abs(profile[:, 1] - target[::3])
    bank = np.abs(profile[:, 0] - profile[:, 2]) / 5
    print(f'{name}: median centre error {np.median(error):.2f} m, '
          f'95th percentile crossfall {np.percentile(bank, 95):.1%}', file=sys.stderr)
print(json.dumps({i: float(h) for i, h in zip(keys, result) if h != heights[i]}))
