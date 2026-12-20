"""Rasterize swissSURFACE3D in bounded memory. Keep the cache beside the raw LAZ."""
import hashlib
from pathlib import Path
import sys

import laspy
import numpy as np


def origin(name):
    east, latitude = map(int, name.split('-'))
    return east*1000-2561200, 1204500-(latitude+1)*1000


def raster(path, expected=None):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if expected and digest != expected:
        raise ValueError(path)
    cache = path.with_suffix('.'+digest+'.v1.npz')
    if cache.exists():
        return cache
    x, z = origin(path.stem)
    # Points exactly on a southern tile edge belong to its neighbour's first
    # row. Retain that extra row here and merge it when assembling windows.
    ground = np.full((2001, 2001), np.inf, dtype=np.float32)
    top = np.zeros_like(ground)
    excluded = np.zeros_like(ground, dtype=bool)
    with laspy.open(path) as cloud:
        print(path.stem, digest, cloud.header.point_count, file=sys.stderr, flush=True)
        for p in cloud.chunk_iterator(500000):
            col = np.floor((np.asarray(p.x)-2561200-x)*2).astype(int)
            row = np.floor((1204500-np.asarray(p.y)-z)*2).astype(int)
            assert min(row.min(), col.min()) >= 0 and max(row.max(), col.max()) <= 2000
            classes = np.asarray(p.classification)
            for keep, grid, op in [(classes == 2, ground, np.minimum),
                                   ((classes >= 3) & (classes <= 5), top, np.maximum)]:
                op.at(grid, (row[keep], col[keep]), np.asarray(p.z)[keep])
            keep = np.isin(classes, [6, 9, 17])
            excluded[row[keep], col[keep]] = True
    with cache.with_suffix('.tmp').open('wb') as f:
        np.savez(f, ground=ground, top=top, excluded=excluded)
    cache.with_suffix('.tmp').replace(cache)
    return cache


def window(paths, left, north, shape):
    ground = np.full(shape, np.inf, dtype=np.float32)
    top = np.zeros_like(ground)
    excluded = np.zeros_like(ground, dtype=bool)
    for name, path in paths.items():
        x, z = origin(name)
        r, c = (z-north)*2, (x-left)*2
        if r >= shape[0] or c >= shape[1] or r < -2000 or c < -2000:
            continue
        dst = np.s_[max(r, 0):r+2001, max(c, 0):c+2001]
        src = np.s_[max(-r, 0):shape[0]-r, max(-c, 0):shape[1]-c]
        with np.load(path) as tile:
            for grid, key, op in [(ground, 'ground', np.minimum), (top, 'top', np.maximum),
                                  (excluded, 'excluded', np.logical_or)]:
                op(grid[dst], tile[key][src], out=grid[dst])
    return ground, top, excluded


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        raster(Path(arg))
