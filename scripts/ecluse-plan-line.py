"""Write the route of the Écluse–Plan funicular and the banks of its cuttings.

python scripts/ecluse-plan-line.py FOLDER, with these files kept outside the repo:
- osm.json: Overpass, way["railway"="funicular"](46.985,6.915,47.000,6.945);out geom;
  © OpenStreetMap contributors, ODbL.
- swissalti3d_2021_2561-1204_0.5_2056_5728.tif and 2561-1205: swissALTI3D 0.5 m,
  © swisstopo.
Needs numpy, rasterio and pyproj.

Writes src/moving/ecluseLine.ts. Distances are in plan from the buffer at Écluse.
"""
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
import rasterio
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
raw = Path(sys.argv[1])
project = Transformer.from_crs(4326, 2056, always_xy=True)
ways = {e['id']: [project.transform(p['lon'], p['lat']) for p in e['geometry']]
        for e in json.loads((raw/'osm.json').read_text())['elements']
        if e['type'] == 'way' and e.get('tags', {}).get('name') == 'Funiculaire Plan-Ecluse'}
# The mapped track is straight between its two ends. Only the two branches of
# the passing loop leave that line, by 1.5 m where they enter their tunnel.
a, b = np.array(ways[865754581][-1]), np.array(ways[35545338][0])
length = float(np.hypot(*(b-a)))
along = (b-a)/length
east = np.array([along[1], -along[0]])
LOOP = {865754577, 35545337, 865754578, 865754579}
for way, nodes in ways.items():
    aside = max(abs(float((np.array(p)-a) @ east)) for p in nodes)
    assert aside < (2.6 if way in LOOP else .3), (way, aside)

tiles = {n: rasterio.open(next(raw.glob(f'swissalti3d_2021_2561-{n}_0.5_2056_5728.tif'))) for n in (1204, 1205)}
grids = {n: t.read(1) for n, t in tiles.items()}


def ground(d, aside=0.):
    e, n = a+along*d+east*aside
    tile = 1204 if n < 1205000 else 1205
    row, column = tiles[tile].index(e, n)
    return float(grids[tile][row, column])-429


# Where the survey sees the bed: the lower station and its short cutting,
# the Boine cutting and the upper cutting. Between them the track is in a
# tunnel, and the heights follow a curve that leaves and meets the surveyed
# slopes. Under the roof of the Plan station the last slope carries on.
OPEN = [(0, 15), (118.5, 171.5), (254.5, 374)]
s = np.arange(0, np.floor(length)+1.)
bed = np.full(len(s), np.nan)
for start, end in OPEN:
    part = (s >= start) & (s <= end)
    seen = np.array([np.median([ground(d, o) for o in (-.75, -.25, .25, .75)]) for d in s[part]])
    # A median over five metres, then a mean over five, as on the Chaumont line.
    pad = np.pad(seen, 2, mode='edge')
    seen = np.array([np.median(pad[i:i+5]) for i in range(len(seen))])
    pad = np.pad(seen, 2, mode='edge')
    bed[part] = np.convolve(pad, np.ones(5)/5, mode='valid')
known = np.flatnonzero(~np.isnan(bed))
for i, j in zip(known, known[1:]):
    if j-i < 2:
        continue
    span = s[j]-s[i]
    low, high = (bed[i]-bed[i-6])/6, (bed[j+6]-bed[j])/6
    t = (s[i+1:j]-s[i])/span
    bed[i+1:j] = ((2*t**3-3*t**2+1)*bed[i]+(t**3-2*t**2+t)*span*low
                  + (3*t**2-2*t**3)*bed[j]+(t**3-t**2)*span*high)
top = known[-1]
bed[top+1:] = bed[top]+(s[top+1:]-s[top])*(bed[top]-bed[top-8])/8
rail = bed+.2  # The head of the rail stands over the bed.

# The top of each bank, three metres from the track, at each row of the
# model's 4 m ground that a cutting replaces (cuttings in ecluseRoute.ts).
banks = []
for start, end in [(5.92, 14), (117.92, 170), (253.92, 374)]:
    row = [start]
    for d in np.arange(start, end+.01, 4):
        for side in (-1, 1):
            row.append(round(10*float(np.median([ground(d, side*o) for o in (2.5, 3, 3.5)]))))
    banks.append(row)

origin = a-np.array([2561200, 1204500])
text = f"""// Written by scripts/ecluse-plan-line.py. Distances in plan from the buffer
// at Écluse. © OpenStreetMap contributors (plan), © swisstopo (heights).
export const start = [{origin[0]:.2f}, {-origin[1]:.2f}];
/** East and south for each metre along the line. */
export const heading = [{along[0]:.5f}, {-along[1]:.5f}];
export const length = {length:.1f};
/** The head of the rail in centimetres, then its rise over each next four metres, to one step past the end. */
export const rise = [
 {', '.join(str(int(v)) for v in np.diff(np.round(rail[::4]*100), prepend=0))}
];
/** Each cutting: where it starts, then the top of its west and east bank every four metres, in decimetres. */
export const banks = [
{chr(10).join(' ' + json.dumps(row) + ',' for row in banks).rstrip(',')}
];
"""
(ROOT/'src/moving/ecluseLine.ts').write_text(text)
# The project's formatter decides the layout of the numbers.
subprocess.run(['npx', 'biome', 'format', '--write', 'src/moving/ecluseLine.ts'], cwd=ROOT, check=True, capture_output=True)
print(f'{length:.1f} m in plan, rail {rail[0]:.1f} to {rail[-1]:.1f} m, '
      f'steepest {100*max(np.diff(rail)):.0f} %')
