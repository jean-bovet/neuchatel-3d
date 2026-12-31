"""Give the lanes between houses their width.

The network draws every residential street 5.26 m wide with two 1.12 m
pavements. Some mapped lanes run between walls that stand closer than that,
so houses end up on the pavement. This script measures, every metre along a
way, the distance from the mapped centreline to the nearest surveyed wall
(swissBUILDINGS3D, as stored in buildings.bin). Where walls stand inside the
standard street for half the length or more, the way is a lane: it gets a
`width` in geography.json, twice the clearance that 95% of its length keeps,
at least 2.5 m and at most the standard carriageway. The network draws such
a way that wide and without pavements. The samples are counted along the whole
way, so the result does not depend on how the way is cut into segments.

Ways in or within 20 m of the centre, ways entering the Bellevaux sheet,
bridges, tunnels and ways without any length are left alone.

The upper Rue Guillaume-Farel is a lane for part of its length only: at the
top the network carries it on a raised approach to the Tivoli abutment, where
its pavements are the retaining edge. Such a way gets a run instead of one
number: `width` is then [[start, end, width]], in metres along the way, from
its first to its last station with a wall inside the standard street, and
the width is measured over that run alone. Outside the run it keeps the
standard street.
Run it after a change to the buildings or to the mapped roads; a second run
changes nothing.
"""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from map_json import dumps

# Half carriageway and pavement, as in src/roads/network.ts.
STANDARD = dict(residential=(2.63, 1.12), living_street=(2.1, 1.12))
NARROWEST = 1.25
# districtNames in src/data/geography.ts.
TILES = ('bellevaux',)
# Ways that are a lane for part of their length: the raised approach to the
# Tivoli abutment in src/roads/network.ts keeps its standard street.
RAISED = {32795606}
# The yard of Chemin Gabriel stands clear of the walls. OpenStreetMap gives its width.
# Chemin-Vieux is a lane on top of a wall, measured on the survey, not between houses.
# The upper Chemin des Grands-Pins runs between two garden walls for 36 m (survey).
MAPPED = {35474168, 44680234, 31739258}
folder = Path(__file__).resolve().parents[1] / 'public/data'
manifest = json.loads((folder / 'buildings-manifest.json').read_text())
# The posts that ground-walls.mjs adds under open roofs are not surveyed.
surveyed = max(b['meshes']['walls']['firstVertex'] + b['meshes']['walls']['vertexCount']
               for b in manifest['buildings'] if not b['id'].endswith('-posts'))
walls = np.fromfile(folder / 'buildings.bin', dtype='<f4', count=surveyed * 3,
                    offset=manifest['meshes']['walls']['positions']['offset']).reshape(-1, 3, 3)[:, :, [0, 2]]
a = walls.reshape(-1, 2).astype(float)
b = np.roll(walls, -1, axis=1).reshape(-1, 2).astype(float)
keep = np.hypot(*(b - a).T) > 0.05
a, b = a[keep], b[keep]
low, high = np.minimum(a, b), np.maximum(a, b)


def stations(points):
    """A point every metre along the whole way, from its start. None without any length."""
    along = np.concatenate(([0], np.cumsum(np.hypot(*np.diff(points, axis=0).T))))
    if along[-1] <= 0.05:
        return None
    d = np.arange(0, along[-1], 1)
    return np.column_stack([np.interp(d, along, points[:, 0]), np.interp(d, along, points[:, 1])])


def enters(points, tile):
    """Whether any segment of the way runs inside the rectangle (west, north, east, south)."""
    for p, q in zip(points, points[1:]):
        first, last = 0.0, 1.0
        for start, step, lo, hi in zip(p, q - p, tile[:2], tile[2:]):
            if step:
                near, far = sorted(((lo - start) / step, (hi - start) / step))
                first, last = max(first, near), min(last, far)
            elif not lo < start < hi:
                first = 2.0
        if last - first > 1e-9:
            return True
    return False


def clearance(s):
    """Distance from each point to the nearest wall."""
    near = ((high > s.min(0) - 8) & (low < s.max(0) + 8)).all(1)
    if not near.any():
        return np.full(len(s), 99.0)
    u, e = a[near], (b - a)[near]
    t = np.clip(((s[:, None] - u) * e).sum(2) / (e * e).sum(1), 0, 1)
    return np.hypot(*np.moveaxis(s[:, None] - u - t[..., None] * e, 2, 0)).min(1)


def main():
    tiles = [json.loads((folder / f'{name}.json').read_text()) for name in TILES]
    tiles = [(t['minX'], t['minZ'], t['minX'] + t['width'], t['minZ'] + t['depth']) for t in tiles]
    path = folder / 'geography.json'
    text = path.read_text()
    data = json.loads(text)
    for road in data['roads']:
        # Walking streets keep the width estimated by hand (docs/sources.md).
        if road['kind'] not in STANDARD or road['id'] in MAPPED:
            continue
        road.pop('width', None)
        if road['bridge'] not in ('', 'no') or road['tunnel'] not in ('', 'no'):
            continue
        points = np.array(road['points'], float)
        spots = None if len(points) < 2 else stations(points)
        if spots is None or (points.max(0) > (-1010, -1010)).all() and (points.min(0) < (1030, 630)).all():
            continue
        if any(enters(points, t) for t in tiles):
            continue
        half, walk = STANDARD[road['kind']]
        free = clearance(spots)
        if road['id'] in RAISED:
            tight = np.flatnonzero(free < half + walk)
            if len(tight):
                first, last = int(tight[0]), int(tight[-1])
                width = round(2 * float(np.clip(np.quantile(free[first:last + 1], 0.05), NARROWEST, half)), 1)
                road['width'] = [[first, last, width]]
                print(road['id'], road['name'], road['width'])
        elif (free < half + walk).mean() >= 0.5:
            road['width'] = round(2 * float(np.clip(np.quantile(free, 0.05), NARROWEST, half)), 1)
            print(road['id'], road['name'], road['width'])
    result = dumps(data)
    if result != text:
        path.write_text(result)


if __name__ == '__main__':
    main()
