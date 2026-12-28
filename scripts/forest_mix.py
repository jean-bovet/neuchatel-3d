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
        cells = [(i, int((t.f - (1204500 - z)) // 10), int((2561200 + x - t.c) // 10))
                 for i, x, z in points]
        _, rows, cols = zip(*cells)
        top, left = min(rows), min(cols)
        if top < 0 or left < 0 or max(rows) >= layer.height or max(cols) >= layer.width:
            raise ValueError('Forest grid does not cover the tree survey')
        window = Window(left, top, max(cols) - left + 1, max(rows) - top + 1)
        grid = layer.read(1, window=window, masked=True).astype('int16').filled(-1)
    flags = ['0'] * len(data['survey'])
    shares = []
    for (i, row, col), (_, x, z) in zip(cells, points):
        share = int(grid[row - top, col - left])
        shares.append(share)
        if conifer(share, x, z):
            flags[i] = '1'
    data['conifers'] = ''.join(flags)
    return shares


if __name__ == '__main__':
    data = json.loads(DATA.read_text())
    sample(data, *sys.argv[1:])
    print(dumps(data), end='')
