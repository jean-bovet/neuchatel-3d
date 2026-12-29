"""Write the Chaumont funicular's route and the hill under its upper part.

python scripts/funicular-line.py FOLDER, with these files kept outside the repo:
- osm.json: Overpass, way["railway"="funicular"](47.008,6.95,47.028,6.965);out geom;
  © OpenStreetMap contributors, ODbL.
- swissalti3d_2021_2563-120N.tif, N 5 to 8: swissALTI3D 0.5 m, © swisstopo.
- laser.npy: x, y, z and class of the 2025 swissSURFACE3D points within 12 m
  of the line (tiles 2563-1205 to 2563-1208, © swisstopo).
Also needs numpy, scipy, shapely, pyproj and tifffile.

Writes src/moving/funicularLine.ts, and `hill` in public/data/distant-terrain.json.
"""
import json
import sys
from pathlib import Path
import numpy as np
import tifffile
from pyproj import Transformer
from scipy.ndimage import median_filter, uniform_filter1d
from shapely import distance, line_locate_point, points
from shapely.geometry import LineString

ROOT = Path(__file__).resolve().parents[1]
raw = Path(sys.argv[1])
project = Transformer.from_crs(4326, 2056, always_xy=True)
WAYS = [1187017140, 32311035, 32736140, 32736141, 32315225, 32315226,
        32315228, 32315229, 965563351, 965563350, 1187017137]
ways = {e['id']: e['geometry'] for e in json.loads((raw/'osm.json').read_text())['elements'] if e['type'] == 'way'}
nodes = []
for way in WAYS:
    part = [project.transform(p['lon'], p['lat']) for p in ways[way]]
    part = [(x-2561200, 1204500-y) for x, y in part]
    if nodes:
        assert np.hypot(nodes[-1][0]-part[0][0], nodes[-1][1]-part[0][1]) < .01, way
        part = part[1:]
    nodes += part
plan = LineString(nodes)

# Median of the ground and bridge points between the rails, every two metres.
laser = np.load(raw/'laser.npy')
x, z = laser[:, 0]-2561200, 1204500-laser[:, 1]
at = points(x, z)
along, aside = line_locate_point(plan, at), distance(plan, at)
soil, deck = [(aside < .45) & (laser[:, 3] == c) for c in (2, 17)]
START, END = 10, 2003  # The two portals.
s = np.arange(START, END+.1, 1)
level = np.full(len(s), np.nan)
for i, d in enumerate(s):
    if 369 < d < 377 or 1524 < d < 1552:  # A footbridge and an underpass.
        continue
    low, high = [laser[m & (abs(along-d) < 1.5), 2] for m in (soil, deck)]
    # The laser also reaches the ground between the open sleepers of a viaduct.
    if len(high) > 3 and (len(low) < 4 or np.median(high) > np.median(low)+.6):
        level[i] = np.percentile(high, 40)-429
    elif len(low) > 3:
        level[i] = np.median(low)-429
good = ~np.isnan(level)
level = np.interp(s, s[good], level[good])
level = uniform_filter1d(median_filter(level, 15, mode='nearest'), 7, mode='nearest')
rail = level+.2  # The head of the rail stands over the ballast.

# Keep the fewest points that stay within 0.3 m in plan and 0.2 m in height.
track = np.array([[*plan.interpolate(d).coords[0], h] for d, h in zip(s, rail)])
def keep(a, b):
    if b-a < 2:
        return []
    t = ((s[a:b+1]-s[a])/(s[b]-s[a]))[:, None]
    e = abs(track[a:b+1]-track[a]*(1-t)-track[b]*t)
    miss = np.maximum(np.hypot(e[:, 0], e[:, 1])/.3, e[:, 2]/.2)
    i = a+int(miss.argmax())
    return keep(a, i)+[i]+keep(i, b) if miss.max() > 1 else []
chosen = [0, *keep(0, len(s)-1), len(s)-1]
tiles = {n: tifffile.imread(raw/f'swissalti3d_2021_2563-{n}.tif') for n in range(1205, 1209)}
def ground(x, z, reach):
    """Mean of the survey over a square, `reach` metres to each side."""
    total = []
    for a in np.arange(-reach, reach+.1, 2):
        for b in np.arange(-reach, reach+.1, 2):
            n = 1204500-z-b
            tile = tiles[int(n//1000)]
            total.append(tile[int((1000-n % 1000)*2-1e-6), int((x+a-1800)*2)])
    return float(np.mean(total))-429

# Bridges between the first and last bridge points, as distances from the lower
# portal. No survey shows the piers: they are spread about 14 m apart, clear of
# what passes below, and the ground is the surveyed level under each.
BRIDGES = [(88, 291), (601, 742), (1121, 1308), (1728, 1786)]
BELOW = [(109, 7), (186, 6), (281, 4), (623, 5), (685, 4), (1219, 5), (1791, 4)]  # Along the mapped line, half width.
piers = []
for a, b in BRIDGES:
    spans = round((b-a)/14)
    for i in range(1, spans):
        d = a+(b-a)*i/spans
        for crossing, half in BELOW:
            off = d+START-crossing
            if abs(off) < half:
                d = crossing-START+(half if off >= 0 else -half)
        x, z, y = track[int(round(d))]
        h = ground(x, z, 0)
        if y-h > 1.8:
            piers.append('[%d, %.1f]' % (round(d), h))

rows = ',\n '.join('[%.1f, %.1f, %.2f]' % tuple(track[i]) for i in chosen)
(ROOT/'src/moving/funicularLine.ts').write_text(
    '// Written by scripts/funicular-line.py: x, z and height of the rail head.\n'
    '// © OpenStreetMap contributors (plan), © swisstopo (heights).\n'
    f'export const nodes = [\n {rows}\n];\n'
    '// Viaducts from and to, then piers and the ground under them, in metres from the lower portal.\n'
    f'export const bridges = {json.dumps(BRIDGES)};\n'
    f'export const piers = [{", ".join(piers)}];\n')

# Columns follow the track, so that the narrow cuttings stay open. The outer
# ones share the way to the straight sides.
WEST, EAST, SOUTH, NORTH = 2130, 2430, -2490, -4130
OFFSETS = [-60, -32, -16, -8, -4.2, -2.4, 2.4, 4.2, 8, 16, 32, 60]
axis, heights = [], []
for z in range(SOUTH, NORTH-1, -10):
    d = min(range(len(s)), key=lambda i: abs(track[i, 1]-z))
    if z >= track[-1, 1]:
        centre = float(np.interp(-z, -track[:, 1], track[:, 0]))
    else:
        centre = float(track[-1, 0]+(z-track[-1, 1])*.0415)
    centre = round(centre, 1)
    axis.append(centre)
    a, b = centre+OFFSETS[0], centre+OFFSETS[-1]
    row = [WEST, WEST+(a-WEST)/3, WEST+(a-WEST)*2/3, *(centre+o for o in OFFSETS), b+(EAST-b)/3, b+(EAST-b)*2/3, EAST]
    for i, x in enumerate(row):
        off = abs(x-centre)
        h = ground(x, z, 0 if off < 5 else 2 if off < 20 else 4)
        if off < 2.5 and z >= track[-1, 1]:
            h = min(h, track[d, 2]-.45)
        heights.append(round(h*10))
path = ROOT/'public/data/distant-terrain.json'
manifest = json.loads(path.read_text())
manifest['hill'] = {
    'source': 'swissALTI3D 0.5 m 2021, 2563-1206 to 2563-1208', 'attribution': '© swisstopo',
    'minX': WEST, 'maxX': EAST, 'south': SOUTH, 'step': 10, 'offsets': OFFSETS, 'axis': axis,
    # Decimetres above 429 m, each as the step from the one before.
    'heights': [int(v) for v in np.diff(heights, prepend=0)]}
text = json.dumps({k: v for k, v in manifest.items() if k != 'hill'}, indent=2)
path.write_text(text[:-2]+',\n  "hill": '+json.dumps(manifest['hill'], ensure_ascii=False, separators=(',', ':'))+'\n}\n')
print(len(chosen), 'track points', len(axis), 'rows', path.stat().st_size, 'bytes')
