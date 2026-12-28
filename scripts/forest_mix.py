"""Infer one crown type per survey row. Run after any tree position edits.

python scripts/forest_mix.py [LV95_TIF] > /tmp/vegetation.json
Compare before replacing public/data/vegetation.json. The default reads a
window over HTTP. Source: FOEN / BAFU, Forest mix rate NFI (2023-10-31).
"""
import hashlib
import json
from pathlib import Path
import sys

import rasterio
from rasterio.windows import Window

from map_json import dumps

SOURCE = ('https://data.geo.admin.ch/ch.bafu.landesforstinventar-waldmischungsgrad/'
          'landesforstinventar-waldmischungsgrad/landesforstinventar-waldmischungsgrad_2056.tif')
DATA = Path(__file__).resolve().parents[1] / 'public/data/vegetation.json'


def conifer(share, x, z):
    # Deciduous crown cover is a proxy for probability in mixed stands.
    if not 0 <= share <= 75:
        return False
    if share <= 25:
        return True
    # Stable across survey reorderings and edits to neighbouring trees.
    key = f'{x:.2f},{z:.2f}'.encode()
    draw = int.from_bytes(hashlib.sha256(key).digest()[:4], 'big')
    return draw * 100 >= share * 2**32


def sample(data, source=SOURCE):
    points = [(i, *(row if len(row) == 4 else data['trees'][row[0]])[:2])
              for i, row in enumerate(data['survey']) if len(row) > 1]
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(source) as layer:
        t = layer.transform
        if (layer.crs != rasterio.crs.CRS.from_epsg(2056) or
                (t.a, t.b, t.d, t.e) != (10, 0, 0, -10) or t.c % 10 or t.f % 10):
            raise ValueError('Expected the LV95 10 m forest mixture grid')
        # Pin the 2023-10-31 FOEN city window, independent of TIFF compression.
        left = int((2558000 - t.c) // 10)
        top = int((t.f - 1209000) // 10)
        if min(left, top) < 0 or left + 700 > layer.width or top + 700 > layer.height:
            raise ValueError('Expected the complete 7 km forest reference window')
        grid = layer.read(1, window=Window(left, top, 700, 700), masked=True).astype('int16').filled(-1)
        if hashlib.sha256(grid.astype('<i2').tobytes()).hexdigest() != (
                'ae7351a0282d8e6913638758aef018c67ecd70a11b37a2650af04693c21e2d14'):
            raise ValueError('Forest mix changed. Review the source edition before updating the checksum.')
        cells = [(i, int((1209000 - (1204500 - z)) // 10), int((2561200 + x - 2558000) // 10))
                 for i, x, z in points]
        if any(not (0 <= row < 700 and 0 <= col < 700) for _, row, col in cells):
            raise ValueError('Tree outside the pinned forest window')
    flags = ['0'] * len(data['survey'])
    shares = []
    for (i, row, col), (_, x, z) in zip(cells, points):
        share = int(grid[row, col])
        shares.append(share)
        if conifer(share, x, z):
            flags[i] = '1'
    data['conifers'] = ''.join(flags)
    return shares


if __name__ == '__main__':
    data = json.loads(DATA.read_text())
    sample(data, *sys.argv[1:])
    print(dumps(data), end='')
