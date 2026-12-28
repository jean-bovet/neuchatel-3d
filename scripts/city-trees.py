"""Python with laspy[lazrs], scipy and Pillow. Run city-trees.py TILE_DIR > vegetation.json
outside the project. Save each asset as TILE_DIR/E-N.laz. The existing vegetation
file supplies only the original map features. The reviewed pilot is regenerated.
First run node scripts/prepare-details.mjs. Use an empty tile cache to rebuild
from scratch. The raw files and generated NPZ rasters stay outside the project.
"""
import json
import re
from pathlib import Path
import subprocess
import sys
from map_json import dumps
from forest_mix import sample
from tree_tiles import origin, raster, window
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.spatial import cKDTree

# https://data.geo.admin.ch/ch.swisstopo.swisssurface3d/swisssurface3d_2025_{tile}/swisssurface3d_2025_{tile}_2056_5728.copc.laz
# Only lake within the grid for 1202, 2561–2564/1203 and 2563–2564/1204.
tiles = {
    '2558-1203': 'acb489684b23868d4c7be85aeaabfbdc30a08a2654e14f989cbeefeb73fb0cb6',
    '2558-1204': '254c66683073fb6244676c53a3fdc22516f2d3691b462aa1314bb08acb06db06',
    '2558-1205': '0af4d4e0cbad9b4b3dcf00983aa5296f71db56ed1ae4b11999fb8bc5499d23bb',
    '2558-1206': '5ebdd02450a916814e115b3b5433dc31d493b57a4cd583bc77c2bc3fcac79194',
    '2559-1203': '00c8a19d92dbbfdd1e6c2fc8749eb54574d9e425301de2076c48204349b30c13',
    '2559-1204': 'b7b930b0259f9ea2f342405abf57f8dfaf53d85eed0e44569bd98e2c25191d00',
    '2559-1205': '164459dde363f55336de8530e4407cfdbc051c7af3368bfd2cb25edde6f4fc07',
    '2559-1206': '0b7d15f6710323fbed66029b487d42eba86b89266eac7427f23f1a0f3c64ef37',
    '2560-1203': 'aaa57f40f1052298a435ef14af29bca94df188f74a314646cd75000a2193ab57',
    '2560-1204': 'de5d082d9f0df45ab7b7cbd9a05fa4fda3a7c34225bf32b1fe869ef45583ed2d',
    '2560-1205': 'fc8eb92819eb13194e84f382b1b2ba0ce619f4702709ce09280e195a1373fc44',
    '2560-1206': '0afa2fab33728d0b479e37c62f45b7468844f03281fec1da47bdbcfe0baf5d36',
    '2561-1204': '95cb9c6d14401a1c6071966026dc0d1aefd3bcb1bd71bfcd7c333b07c16186a4',
    '2561-1205': '481cc2c4e52b8fa4caaf4d02818b222110396575e6f1e2d807dc50008d58e66a',
    '2561-1206': '4cae9b60b5a3037b7f603159d2447476f1e5ec34f85c661da1351602f8e09ad5',
    '2562-1204': 'cf931fdff26dd92370ed28c426c846f97d939baef67cd5c6091729419aa70309',
    '2562-1205': '94af733099b9182affced95798592edaa3e56b202f8ff7358d0455a6f69e2990',
    '2562-1206': '306c3ef0c76072afef597792591bc04c7f12aaaa4c62d7e7cfe0fffb4f79293e',
    '2563-1205': '3fdfc13324c8726948e7ffc64d572ce5042e2de55eef0855869ac2de52caf6d1',
    '2563-1206': '470194a82812c8f39cca95ae656eeb1167dcbb1046874a7fa3afb96b98b43fd6',
    '2564-1205': '00326b7ad4a2fc50fafe4c6b55d8a345c3cc6482f850d442d5d2ebe7aae14664',
    '2564-1206': 'e6fa0eae90aae53ad4afc49af537347ef26e626861d7b6c2f7aa50beb674e375',
}
folder = Path(sys.argv[1])
root = Path(__file__).resolve().parents[1]
data = root/'public/data'
vegetation = json.loads((data/'vegetation.json').read_text())
survey = json.loads(subprocess.check_output([
    sys.executable, root/'scripts/pury-trees.py', folder/'2561-1204.laz']))
paths = {name: raster(folder/(name+'.laz'), digest) for name, digest in tiles.items()}
geo = json.loads((data/'geography.json').read_text())
positions = json.loads((data/'buildings-manifest.json').read_text())['meshes']['roofs']['positions']
tris = np.fromfile(data/'buildings.bin', '<f4', positions['count'],
                   offset=positions['offset']).reshape(-1, 3, 3)
widths = dict(motorway=13, primary=11, secondary=10, tertiary=7,
              residential=6, service=4, pedestrian=4, living_street=5)
# Read the same custom planting as the viewer. Generate with
# node scripts/prepare-details.mjs before running this script.
with (root/'.generated/ground.bin').open('rb') as f:
    plans = json.loads(f.read(int.from_bytes(f.read(4), 'little')))['places']
custom = json.loads((data/'district.json').read_text())['trees']
for plan in plans.values():
    custom.extend(plan['trees'])
# Planting generated at runtime outside the prepared plans.
custom.extend([[68.7,-279.4], [363,-376], [360,-369], [375,-338], [382,-330],
               [414,-393], [426,-382], [435,-373], [436,-352], [431,-346],
               [281,-34], [288,-38], [294,-42], [300,-46], [306,-50], [311,-53],
               [376,-97], [382,-101], [389,-105], [395,-109], [401,-113], [410,-118],
               [356,-136], [369,-143], [397,-162]])
custom.extend([4+i*10.3, 179.6-i*.57] for i in range(9))
jardin = (root/'src/places/jardinData.ts').read_text()
custom.extend(json.loads(re.search(r'const trees:\s*XY\[\]\s*=([^;]*);', jardin)[1]))
planted = cKDTree([p[:2] for p in custom])
mapped = vegetation['trees']
trunks = cKDTree(mapped)
used = {row[0] for row in survey if len(row) < 4}
occupied = {}
for row in survey:
    if len(row) > 1:
        x, z = row[:2] if len(row) == 4 else mapped[row[0]]
        occupied.setdefault((int(x//16), int(z//16)), []).append((x,z,row[-1]))


def contains(bounds, x, z):
    return ((bounds['minX'] <= x) & (x <= bounds['minX']+bounds['width']) &
            (bounds['minZ'] <= z) & (z <= bounds['minZ']+bounds['depth']))


core = json.loads((data/'terrain-core.json').read_text())['terrain']
city = geo['terrain']


def check_coverage():
    # Derive land from the full shoreline. The terrain water mask has an
    # inland buffer and could hide missing narrow strips along the quays.
    lake = max(geo['water'], key=len)
    east, north, _ = geo['origin']
    west = int(east + city['minX'])
    south = int(north - city['minZ'] - city['depth'])
    blocks = 0
    for e in range(west//1000, (west+city['width'])//1000+1):
        for n in range(south//1000, (south+city['depth'])//1000+1):
            name = f'{e}-{n}'
            x, z = origin(name)
            water = Image.new('L', (2000, 2000))
            ImageDraw.Draw(water).polygon([((a-x)*2, (b-z)*2) for a,b in lake], fill=1)
            offsets = np.arange(2000)*.5+.25
            land = (np.asarray(water) == 0) & contains(city, x+offsets, z+offsets[:,None])
            if not land.any():
                continue
            with np.load(paths[name]) as tile:
                returns = np.isfinite(tile['ground']) | (tile['top'] > 0) | tile['excluded']
            # Require a return in every 20 m square intersecting land.
            occupied = returns[:2000,:2000].reshape(50,40,50,40).any(axis=(1,3))
            needed = land.reshape(50,40,50,40).any(axis=(1,3))
            if (needed & ~occupied).any():
                raise ValueError(f'Missing land coverage in {name}')
            blocks += int(needed.sum())
    print(blocks, 'land blocks covered', file=sys.stderr)


def reserve(bounds):
    for j, point in enumerate(mapped):
        if contains(bounds, *point) and j not in used and planted.query(point)[0] < 4.5:
            survey.append([j])
            used.add(j)


def process(x0, z0, width, depth, central=False):
    # Recreate the reviewed central window first. For the surrounding grid
    # each peak belongs to one tile, but its measurements use adjacent data.
    left, north = x0-20, z0-20
    shape = (2*(depth+40), 2*(width+40))
    ground, top, excluded = window(paths, left, north, shape)
    distance, nearest = nd.distance_transform_edt(~np.isfinite(ground), return_indices=True)
    height = top - ground[tuple(nearest)]
    height[(distance > 20) | (height < 2.5) | (height > 48)] = 0
    del nearest, distance, ground, top
    smooth = nd.gaussian_filter(height, 1.6)
    peaks = np.argwhere((smooth == nd.maximum_filter(smooth, 11)) & (smooth > 4))
    cells = np.argwhere(height > 0)
    distance, owner = cKDTree(peaks).query(cells, distance_upper_bound=16)
    order = owner.argsort(kind='stable')
    starts = np.searchsorted(owner[order], np.arange(len(peaks)+1))

    def pixels(points):
        return [((x-left)*2, (z-north)*2) for x, z in points]

    mask = Image.new('L', shape[::-1]) if central else Image.fromarray(excluded.astype('uint8'))
    draw = ImageDraw.Draw(mask)
    for ring in ([max(geo['water'], key=len)] if central else geo['water']):
        draw.polygon(pixels(ring), fill=1)
    nearby = ((tris[:,:,0].max(axis=1) >= left) & (tris[:,:,0].min(axis=1) <= x0+width+20) &
              (tris[:,:,2].max(axis=1) >= north) & (tris[:,:,2].min(axis=1) <= z0+depth+20))
    for tri in tris[nearby]:
        draw.polygon(pixels(tri[:, ::2]), fill=1)
    mask = mask.filter(ImageFilter.MaxFilter(9))
    draw = ImageDraw.Draw(mask)
    for road in geo['roads'] + geo['railFeatures']:
        if road.get('tunnel') and road['tunnel'] != 'no':
            continue
        kind = road.get('kind', 'rail').split('_link')[0]
        road_width = widths.get(kind, 4 if kind in ('rail', 'unclassified') else 2)
        draw.line(pixels(road['points']), fill=1, width=2*road_width, joint='curve')
    draw.polygon(pixels(json.loads(jardin.split('const lawn:XY[]=')[1].split(';')[0])), fill=1)

    def blocked(x, z):
        return (not contains(city, x, z) or contains(core, x, z) != central or
                (not central and abs(.86*(x-1037)-.51*(z+245)+4) < 15 and
                 abs(.51*(x-1037)+.86*(z+245)) < 13) or
                max(abs(x), abs(z)) < 150 or
                mask.getpixel((int((x-left)*2), int((z-north)*2))) or
                (107 < x < 281 and abs((x-116)*.54346+(z-194)*.83945+17.68) < 5.1) or
                (-69 < x < 99 and (130 if x < 1 else 175-x*.055) < z < 193) or
                (abs(.883*(x-733)-.47*(z+33)) < 30 and abs(.47*(x-733)+.883*(z+33)) < 12))

    for i in np.argsort(-smooth[tuple(peaks.T)], kind='stable'):
        row, col = peaks[i]
        x, z = float(left+(col+.5)/2), float(north+(row+.5)/2)
        if not (x0 <= x < x0+width and z0 <= z < z0+depth):
            continue
        points = cells[order[starts[i]:starts[i+1]]]
        radius = round(float(np.sqrt(len(points)*.25/np.pi)), 1)
        if radius < 1.7 or blocked(x, z):
            continue
        levels = height[tuple(points.T)]
        # Reject flat surfaces and thin linear features. Use the upper canopy,
        # excluding isolated returns above it.
        if np.std(levels) < .75 or np.linalg.eigvalsh(np.cov(points.T))[0] < 1.6:
            continue
        h = round(float(np.percentile(levels, 98)), 1)
        d, j = trunks.query([x,z])
        match = d <= max(4.5, radius)
        if match:
            x, z = mapped[j]
            if j in used or blocked(x, z):
                continue
        if planted.query([x,z])[0] < max(5, radius):
            continue
        a, b = int(x//16), int(z//16)
        if any((x-u)**2+(z-v)**2 < max(5, .75*(r+radius))**2
               for k in range(a-1, a+2) for l in range(b-1, b+2)
               for u,v,r in occupied.get((k,l), ())):
            continue
        occupied.setdefault((a,b), []).append((x,z,radius))
        if match:
            used.add(j)
            survey.append([int(j),h,radius])
        else:
            survey.append([x,z,h,radius])


check_coverage()
reserve(core)
process(core['minX'], core['minZ'], core['width'], core['depth'], central=True)
print('core', len(survey), file=sys.stderr)
custom.extend([[-1101,409], [-1089,400], [-1086,396], [-1124,381], [-1136,390], [-1115,389]])
planted = cKDTree([p[:2] for p in custom])
reserve(city)
for name in tiles:
    x, z = origin(name)
    start = len(survey)
    process(x, z, 1000, 1000)
    print(name, len(survey)-start, file=sys.stderr, flush=True)

vegetation['survey'] = survey
sample(vegetation)
print(dumps(vegetation), end='')
