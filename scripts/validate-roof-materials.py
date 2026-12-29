"""Check sampling without downloads. Run with scripts/requirements.txt installed."""
import numpy as np
from shapely import box

from roof_materials import FINISH, classify, material, sample

# A 1 m square centred on a tile junction. Encode both tile and in-tile
# position to catch reversed rows, half-pixel shifts and lost neighbours.
class Grid:
    def __init__(self, e, n):
        self.e, self.n = e, n

    def __getitem__(self, key):
        _, rows, cols = key
        east = (self.e - 2561) * 4000 + cols
        north = (self.n - 1204) * 4000 + 3999 - rows
        return np.array([east + 2, north + 2, np.full_like(rows, 1)])


origin = [2561200, 1204500, 429]
pixels = sample(box(-200.5, 499.5, -199.5, 500.5), origin, Grid)
assert pixels.tolist() == [[x, n, 1] for n in (3, 2, 1, 0) for x in range(4)]
for finish, rgb in FINISH.items():
    sample_rgb = [120, 104, 96] if finish == 'aged tile' else rgb
    name, tint = classify(np.tile(sample_rgb, (20, 1)))
    assert name == finish and np.max(abs(tint * 255 - rgb)) <= 6.0001
pixels = np.tile([245, 76, 50], (100, 1))
pixels[:35] = 0
name, tint = classify(pixels)
assert name == 'clay' and np.max(abs(tint * 255 - FINISH[name])) <= 6.0001
pixels[35] = 0
assert classify(pixels) == ('shadow', None)
assert classify(pixels[:0]) == ('insufficient', None)
weathered = np.tile([124, 117, 110], (20, 1))
assert classify(weathered, True)[0] == 'aged tile'
assert classify(weathered, False)[0] == 'gravel'


def finish(width, height, walls=6):
    building = {'bounds': [0, 0, 0, width, height, 10], 'meshes': {'walls': {'vertexCount': walls}}}
    a, b, c, d = (0, 0, 0), (width, 0, 0), (width, 0, 10), (0, 0, 10)
    triangles = np.array([[a, b, c], [a, c, d]])
    read = lambda e, n: np.broadcast_to(np.uint8(140), (3, 4000, 4000))
    return material(building, triangles, origin, read)[0]


assert finish(8, 30) == 'gravel'
assert finish(7.99, 30) == 'small'
assert finish(8, 30.01) == 'tall'
assert finish(8, 1, 0) == 'canopy'
print('PASS: LV95 tile junction, seven finishes, tint and fallback thresholds')
