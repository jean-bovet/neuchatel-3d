"""Infer one roof finish per swissBUILDINGS3D object from SWISSIMAGE © swisstopo."""
from functools import lru_cache
import hashlib
from pathlib import Path
import shutil
import tempfile

import numpy as np
import rasterio
import requests
import shapely

# Pin the 2023 edition. Check even cached tiles before using their pixels.
SHA256 = {
    '2558-1203': 'b8999718336b4f879b19ad1f513cf528ba882cf6abeb8979f534a6967adae59b',
    '2558-1204': '8a8c40ddf4a62cacb48cde68225ce64c0b706aa52845a7a834e4a71810162756',
    '2559-1203': '4af81a7f338821457f332f6d2774f0044a027fc92cf82ed9473999d2ccdb8b7b',
    '2559-1204': '068756037d81cd6aa22dafd58ad89a1ea9701df8f3301fc6d2cd67fa682ae315',
    '2559-1205': '78fa9ad46f48337d51a6afd821faad510d47249b0d9d34bc5268972ffc585a17',
    '2560-1203': 'cec0309662427705d13c8d6b44606c84d3ee5ea5d3149401e9d91c7bb6d0d029',
    '2560-1204': '3b83519b177771902bbff4dd59cddcb13ce87f74cb5e6e553751129c7cf027cc',
    '2560-1205': 'f4a54c0e887b9b3143ff92534c55fbc7bdeab3eab922a991e663370cc10d8f95',
    '2561-1204': '7c7466bc006bcf6f835a1540bbe8cfeaca728b2e0af046aac6af4702db1704fc',
    '2561-1205': 'c382fd6b719cdd67df5118f5fd5652707ec4f3ad6e467bff046fcef698569af3',
    '2562-1204': '53933bbe8fdcb8cd3365fdd8d4a57eb157fe4f940ea7c8f59a84e738482388df',
    '2562-1205': '5d893f2f97489fc610162c7dc507f3fc2e8040a9a2307227a995c281a4370de1',
    '2563-1205': 'b09d1f92b30d19cfc7203792cd56daf1776063dd66b2d821bc3aa5999879b381',
    '2563-1206': 'c2be53f828a90ee81eefdaf07b11be49708af1e67c8837afd02d991ec78bdd0d',
}

# Interpreted sRGB finishes, before converting to the viewer's linear bytes.
FINISH = {
    'clay': (150, 87, 59),
    'aged tile': (125, 98, 78),
    'slate': (97, 104, 108),
    'gravel': (143, 141, 136),
    'light membrane': (196, 197, 192),
    'solar': (61, 76, 94),
    'green': (98, 118, 76),
}


def tile(cache, east, north):
    stem = f'swissimage-dop10_2023_{east}-{north}'
    path = cache / f'{stem}_0.1_2056.tif'
    if not path.exists():
        url = f'https://data.geo.admin.ch/ch.swisstopo.swissimage-dop10/{stem}/{path.name}'
        with requests.get(url, stream=True, timeout=120) as response:
            response.raise_for_status()
            with tempfile.NamedTemporaryFile(dir=cache, delete=False) as tmp:
                shutil.copyfileobj(response.raw, tmp)
        Path(tmp.name).replace(path)
    with path.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != SHA256[f'{east}-{north}']:
            raise ValueError(f'Unexpected SWISSIMAGE checksum: {path.name}')
    with rasterio.open(path) as src:
        expected = rasterio.transform.from_origin(east * 1000, (north + 1) * 1000, .1, .1)
        if (src.crs != rasterio.crs.CRS.from_epsg(2056) or src.transform != expected
                or src.shape != (10000, 10000) or src.count != 3 or src.dtypes[0] != 'uint8'):
            raise ValueError(f'Unexpected SWISSIMAGE grid: {path.name}')
        return src.read(out_shape=(3, 4000, 4000), resampling=rasterio.enums.Resampling.average)


def sample(outline, origin, read):
    # Quarter-metre pixel centres in east/south scene axes. Split at kilometre
    # boundaries in LV95 so even a roof across four tiles has one median.
    x0, z0, x1, z1 = outline.bounds
    x = np.arange(np.floor(x0 * 4), np.ceil(x1 * 4), dtype=int)
    z = np.arange(np.floor(z0 * 4), np.ceil(z1 * 4), dtype=int)
    rows, cols = np.nonzero(shapely.contains_xy(outline, (x + .5) / 4, (z[:, None] + .5) / 4))
    e = origin[0] * 4 + x[cols]
    n = origin[1] * 4 - 1 - z[rows]
    pixels = np.empty((len(e), 3), dtype=np.uint8)
    for east in np.unique(e // 4000):
        for north in np.unique(n[e // 4000 == east] // 4000):
            inside = (e // 4000 == east) & (n // 4000 == north)
            pixels[inside] = read(east, north)[:, 3999 - n[inside] % 4000, e[inside] % 4000].T
    return pixels


def classify(pixels, pitched=False):
    if len(pixels) < 16:
        return 'insufficient', None
    # Approximate deep shadow by luma. Preserve blue-black panel highlights.
    shadow = pixels @ np.array([.299, .587, .114]) < 48
    if shadow.mean() > .35:
        return 'shadow', None
    rgb = np.median(pixels[~shadow], axis=0)
    r, g, b = rgb
    if g > r + 5 and g > b + 10:
        name = 'green'
    elif b > r + 12 and b > g + 4 and g < 116:
        name = 'solar'
    elif r - g >= 21 and r - b >= 30:
        name = 'clay'
    elif (r - g >= 12 and r - b >= 19) or (pitched and r - g >= 6 and r - b >= 11):
        name = 'aged tile'
    elif rgb.mean() >= 170:
        name = 'light membrane'
    elif not pitched and rgb.mean() >= 115:
        name = 'gravel'
    else:
        name = 'slate'
    # Tint only the chromatic component. Do not bake in the flight's sunlight.
    base = np.array(FINISH[name])
    delta = (rgb - rgb.mean()) - (base - base.mean())
    return name, (base + np.clip(delta * .25, -6, 6)) / 255


def material(building, triangles, origin, read):
    bounds = building['bounds']
    if bounds[4] - bounds[1] > 30:
        return 'tall', None
    if not building['meshes']['walls']['vertexCount']:
        return 'canopy', None
    # Union before insetting to preserve ridges, holes and internal triangle edges.
    faces = shapely.polygons(triangles[:, :, [0, 2]])
    roof = shapely.union_all(faces[shapely.area(faces) > 0])
    if roof.area < 80:
        return 'small', None
    inset = roof.buffer(-.6)
    if inset.is_empty:
        return 'insufficient', None
    # Weathered tiles can be barely warm. Accept that weaker signal on
    # pitched roofs, using projected versus actual area (~16 degrees).
    a, b, c = triangles.transpose(1, 0, 2)
    normals = np.cross(b - a, c - a)
    pitched = np.abs(normals[:, 1]).sum() < .96 * np.linalg.norm(normals, axis=1).sum()
    return classify(sample(inset, origin, read), pitched)


def recolor(manifest, binary, cache, fallback, linear):
    cache = cache.expanduser().resolve()
    if cache.is_relative_to(Path(__file__).resolve().parents[1]):
        raise ValueError('Choose a SWISSIMAGE cache outside the repository')
    cache.mkdir(parents=True, exist_ok=True)
    read = lru_cache(maxsize=4)(lambda e, n: tile(cache, e, n))
    mesh = manifest['meshes']['roofs']
    pos = mesh['positions']
    vertices = np.frombuffer(binary, '<f4', pos['count'], pos['offset']).reshape(-1, 3)
    colors = mesh['colors']
    output = np.frombuffer(binary, 'u1', colors['count'], colors['offset']).reshape(-1, 3)
    counts = {}
    for building in sorted(manifest['buildings'], key=lambda b: b['bounds'][0]):
        section = building['meshes']['roofs']
        start, length = section['firstVertex'], section['vertexCount']
        if not length:
            continue
        roof = slice(start, start + length)
        name, rgb = material(building, vertices[roof].reshape(-1, 3, 3), manifest['origin'], read)
        counts[name] = counts.get(name, 0) + 1
        color = fallback(building['id'])['roofs'] if rgb is None else linear(rgb)
        output[roof] = [round(c * 255) for c in color]
    print('Roof materials and fallbacks:', counts)
