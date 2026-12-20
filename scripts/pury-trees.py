"""Run with Python, laspy[lazrs], scipy and Pillow. Pass the original LAZ path.
Print the vegetation.json survey field to stdout. Optional second argument is a SWISSIMAGE 2023
2561-1204 10 cm TIFF for a local review overlay next to the TIFF.
"""
import hashlib
import json
from pathlib import Path
import sys

import laspy
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree

# https://data.geo.admin.ch/ch.swisstopo.swisssurface3d/swisssurface3d_2025_2561-1204/swisssurface3d_2025_2561-1204_2056_5728.copc.laz
tile = Path(sys.argv[1])
if hashlib.sha256(tile.read_bytes()).hexdigest() != '95cb9c6d14401a1c6071966026dc0d1aefd3bcb1bd71bfcd7c333b07c16186a4':
    raise ValueError('Expected original 2025 Pury tile')
data = Path(__file__).resolve().parents[1] / 'public/data'
# Half-metre cells with a 15 m buffer for crowns crossing the boundary.
size = 660
ground = np.full((size, size), np.inf)
top = np.zeros_like(ground)
with laspy.open(tile) as cloud:
    for p in cloud.chunk_iterator(500000):
        col = np.floor((np.asarray(p.x)-2561200)*2+330).astype(int)
        row = np.floor((1204500-np.asarray(p.y))*2+330).astype(int)
        ok = (row >= 0) & (row < size) & (col >= 0) & (col < size)
        for mask, grid, op in [(p.classification == 2, ground, np.minimum),
                               (np.isin(p.classification, [3, 4, 5]), top, np.maximum)]:
            keep = ok & mask
            op.at(grid, (row[keep], col[keep]), np.asarray(p.z)[keep])

nearest = nd.distance_transform_edt(~np.isfinite(ground), return_indices=True, return_distances=False)
height = top - ground[tuple(nearest)]
height[height < 2.5] = 0
smooth = nd.gaussian_filter(height, 1.6)
peaks = np.argwhere((smooth == nd.maximum_filter(smooth, 11)) & (smooth > 4))
# Assign vegetation returns to the nearest peak, limited to an 8 m radius.
cells = np.argwhere(height > 0)
distance, owner = cKDTree(peaks).query(cells)

# Rasterise roofs instead of excluding entire rectangular building bounds.
mask = Image.new('L', (size, size))
draw = ImageDraw.Draw(mask)
positions = json.loads((data/'buildings-manifest.json').read_text())['meshes']['roofs']['positions']
tris = np.fromfile(data/'buildings.bin', '<f4', positions['count'], offset=positions['offset']).reshape(-1, 3, 3)
for tri in tris[(abs(tris[:, :, ::2]) < 190).all(axis=(1, 2))]:
    draw.polygon([tuple(point) for point in tri[:, ::2]*2+330], fill=1)
clearance = nd.distance_transform_edt(np.asarray(mask) == 0)
roads = json.loads((data/'geography.json').read_text())['roads']
for road in roads:
    if road.get('tunnel') or road.get('bridge'):
        continue
    width = {'primary': 11, 'secondary': 10, 'tertiary': 7, 'residential': 6, 'service': 4}.get(road['kind'])
    if width:
        draw.line([(x*2+330, z*2+330) for x, z in road['points']], fill=1, width=2*width)

source = json.loads((data/'vegetation.json').read_text())['trees']
mapped = np.array([p[:2] for p in source
                   if max(map(abs, p[:2])) < 165])
# Existing place models (Pury, Temple, Godet, Borel) and district planting.
custom = [[44,80],[61,81],[32,84],[71,84],[30,72],[66,68],
          [107,-84.5],[113,-87],[119,-89.6],[-153,33.34],[-122,47.04],
          [-94,59.58],[-68,71.22],[-141.9,63.7],[-141.67,-146.36]]
# Ambiguous detections in the 2023 SWISSIMAGE overlay (roofs, deep
# shadows, paving or a second peak in the same canopy). Peak cells only.
omit = {(-50.75,-129.75),(43.25,-94.75),(-141.25,26.75),
        (-19.75,31.75),(112.25,-120.25),(-23.25,67.25)}
trees = []
used = set()
for i in sorted(range(len(peaks)), key=lambda i: -smooth[tuple(peaks[i])]):
    row, col = peaks[i]
    x, z = (col-329.5)/2, (row-329.5)/2
    if max(abs(x), abs(z)) >= 150 or (x,z) in omit:
        continue
    points = cells[(owner == i) & (distance < 16)]
    levels = height[tuple(points.T)]
    # Reject poles, narrow wires and flat shelters. Use equivalent circular
    # radius of occupied cells, and a robust upper height above LN02 ground.
    radius = np.sqrt(len(points)*.25/np.pi)
    h = np.percentile(levels, 98)
    if radius < 1.65 or np.std(levels) < .75 or np.linalg.eigvalsh(np.cov(points.T))[0] < 1.6:
        continue
    distances = np.hypot(mapped[:, 0]-x, mapped[:, 1]-z)
    j = distances.argmin()
    match = distances[j] <= max(4.5, radius)
    if match:
        if j in used:
            continue
        x, z = mapped[j]
    elif mask.getpixel((int(col), int(row))) or clearance[row, col] < 5:
        continue
    if any(np.hypot(x-a,z-b) < (4.5 if match else 5.5) for a,b in custom):
        continue
    if -69 < x < 99 and z > (130 if x < 1 else 175-x*.055):
        continue
    if not match and any(np.hypot(x-a, z-b) < max(5, .75*(radius+r)) for a,b,_,r in trees):
        continue
    if match:
        used.add(j)
    trees.append([float(x), float(z), round(float(h), 1), round(float(radius), 1)])

# Keep the original OSM list intact. A mapped index alone reserves a
# handcrafted tree. Otherwise append height and equivalent radius in metres
# to either the mapped index or a new east/south position.
survey = []
for x,z,h,r in sorted(trees):
    pos = [source.index([x,z])] if [x,z] in source else [x,z]
    survey.append(pos+[h,r])
survey.extend([i] for i,(x,z) in enumerate(source)
              if any(np.hypot(x-a,z-b) < 4.5 for a,b in custom))
print(json.dumps(survey, separators=(',', ':')))
print(len(trees), 'trees,', len(used), 'mapped', file=sys.stderr)
if len(sys.argv) > 2:
    photo = Path(sys.argv[2])
    image = Image.open(photo).crop((500, 3500, 3500, 6500)).resize((900, 900))
    overlay = ImageDraw.Draw(image)
    for x,z in mapped:
        overlay.ellipse((447+x*3,447+z*3,453+x*3,453+z*3), fill='yellow')
    for i,(x,z,h,r) in enumerate(sorted(trees)):
        overlay.ellipse((450+3*(x-r),450+3*(z-r),450+3*(x+r),450+3*(z+r)), outline='cyan')
        overlay.text((450+x*3,450+z*3), str(i), fill='white')
    image.save(photo.with_suffix('.review.jpg'), quality=95)
