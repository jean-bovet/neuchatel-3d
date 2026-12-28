"""Run clear-trunks.py after city-trees.py. It edits public/data/vegetation.json.
The survey gives the centre of each crown, not its trunk. Where that centre
falls on a drawn road, track or path outside the central terrain, move it to
the nearest clear spot beside the way, never further than the crown radius
and never past the edge of the terrain, where the viewer draws no tree.
Heights and radii stay as measured, positions stay on the half-metre cells
that map-encoding.mjs packs. A second run changes nothing.
"""
import json
from pathlib import Path
from map_json import dumps
from forest_mix import sample

data = Path(__file__).resolve().parents[1]/'public/data'
vegetation = json.loads((data/'vegetation.json').read_text())
geo = json.loads((data/'geography.json').read_text())
core = json.loads((data/'terrain-core.json').read_text())['terrain']
buildings = json.loads((data/'buildings-manifest.json').read_text())['buildings']
# Drawn half widths: src/ground/terrain.ts, places/network.ts and places/paths.ts.
half = dict(motorway=3.5, primary=3.5, secondary=3.5, tertiary=3, residential=2.63,
            service=1.7, unclassified=2.1, living_street=2.1, track=2.1, cycleway=1.5,
            path=.83, footway=1, pedestrian=1, steps=1, rail=2)


def index(items):
    cells = {}
    for item, (a, b, c, d) in items:
        for i in range(int(a//16), int(c//16)+1):
            for j in range(int(b//16), int(d//16)+1):
                cells.setdefault((i, j), []).append(item)
    return lambda x, z: cells.get((int(x//16), int(z//16)), ())


def legs():
    for road in geo['roads'] + geo['railFeatures']:
        if any(road.get(k) not in (None, '', 'no') for k in ('tunnel', 'bridge')):
            continue
        r = half.get(road.get('kind', 'rail').split('_link')[0], 2.1)
        if road.get('id') == 43141407:  # The wider lakeside cycle path.
            r = 2.1
        for (x, z), (u, v) in zip(road['points'], road['points'][1:]):
            yield (x, z, u-x, v-z, r), (min(x,u)-r-2, min(z,v)-r-2, max(x,u)+r+2, max(z,v)+r+2)


def overlap(x, z, trunk):
    worst = 0
    for a, b, dx, dz, r in ways(x, z):
        t = max(0, min(1, ((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz or 1)))
        worst = max(worst, r+trunk-((x-a-t*dx)**2+(z-b-t*dz)**2)**.5)
    return worst


def inside(x, z):
    return {id(b) for b in houses(x, z) if b[0]-1 < x < b[3]+1 and b[2]-1 < z < b[5]+1}


def outside_core(x, z):
    return not (core['minX']-4 <= x <= core['minX']+core['width']+4 and
                core['minZ']-4 <= z <= core['minZ']+core['depth']+4)


def on_terrain(x, z):
    t = geo['terrain']
    return t['minX'] <= x <= t['minX']+t['width'] and t['minZ'] <= z <= t['minZ']+t['depth']


ways = index(legs())
houses = index((b['bounds'], (b['bounds'][0]-1, b['bounds'][2]-1, b['bounds'][3]+1, b['bounds'][5]+1))
               for b in buildings)
trees = [row if len(row) == 4 else vegetation['trees'][row[0]] for row in vegetation['survey']]
occupied = {}
for row in trees:
    occupied.setdefault((int(row[0]//16), int(row[1]//16)), []).append(row)
steps = sorted((i*i+j*j, i/2, j/2) for i in range(-12, 13) for j in range(-12, 13))
moved, left = [], []
for row in vegetation['survey']:
    if len(row) != 4 or not outside_core(*row[:2]):
        continue
    x, z, h, radius = row
    trunk = .025*h+.05
    if not overlap(x, z, trunk):
        continue
    near = [r for i in (-1, 0, 1) for j in (-1, 0, 1)
            for r in occupied.get((int(x//16)+i, int(z//16)+j), ()) if r is not row]
    for d, i, j in steps:
        u, v = x+i, z+j
        if d > 4*radius**2:
            left.append(row)
            break
        if (not overlap(u, v, trunk) and outside_core(u, v) and on_terrain(u, v) and inside(u, v) <= inside(x, z) and
                all((u-r[0])**2+(v-r[1])**2 > 6.25 for r in near)):
            row[:2] = u, v
            moved.append(d**.5/2)
            break
if moved or 'conifers' not in vegetation:
    sample(vegetation)
(data/'vegetation.json').write_text(dumps(vegetation))
print(len(moved), 'moved, at most', round(max(moved, default=0), 2), 'm;', len(left), 'without room:', left[:12])
