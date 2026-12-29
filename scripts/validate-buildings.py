"""Validate packaged building buffers and sample source-geometry fidelity."""
import argparse
from download.raw_cache import cache_dir
import array
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
import zipfile

from roof_audit import audit

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--packaged-only', action='store_true', help='skip the private CityGML comparison')
args = parser.parse_args()

manifest = json.loads(Path('public/data/buildings-manifest.json').read_text())
binary = Path('public/data/buildings.bin').read_bytes()
assert manifest['origin'] == [2561200, 1204500, 429]
assert manifest['count'] == 3864
assert manifest['colorSpace'] == 'linear-srgb'
# One source object contains no retained roof/wall geometry, so has no bounds.
# ground-walls.mjs adds one record of posts per open roof.
posts = [b for b in manifest['buildings'] if b['id'].endswith('-posts')]
assert len(manifest['buildings']) - len(posts) == 3863
ids = [b['id'] for b in manifest['buildings']]
assert len(ids) == len(set(ids))
for building in manifest['buildings']:
    bounds = building['bounds']
    assert len(bounds) == 6 and all(math.isfinite(v) for v in bounds)
    assert all(bounds[i] <= bounds[i+3] for i in range(3))

decoded = {}
sections = []
triangles = 0
for name, mesh in manifest['meshes'].items():
    for kind, width in [('positions', 4), ('colors', 1)]:
        section = mesh[kind]
        offset, count = section['offset'], section['count']
        assert isinstance(offset, int) and isinstance(count, int)
        assert offset >= 0 and count > 0
        assert offset + count * width <= len(binary)
        sections.append((offset, offset + count*width))
    position = mesh['positions']
    assert position['offset'] % 4 == 0
    assert position['count'] % 9 == 0
    assert mesh['colors']['count'] == position['count']
    values = array.array('f')
    values.frombytes(binary[position['offset']:position['offset']+position['count']*4])
    if sys.byteorder != 'little':
        values.byteswap()
    assert all(math.isfinite(v) for v in values)
    # Independent expected local extent of this specific surveyed tile.
    assert all(-2500 < v < 2100 for v in values[0::3])
    assert all(-5 < v < 302 for v in values[1::3])
    assert all(-1510 < v < 1290 for v in values[2::3])
    decoded[name] = values
    triangles += position['count'] // 9
assert triangles - sum(b['meshes']['walls']['vertexCount']//3 for b in posts) == 287034
sections.sort()
assert all(a[1] <= b[0] for a, b in zip(sections, sections[1:]))
assert sections[-1][1] == len(binary)

audit(manifest, decoded)
if args.packaged_only:
    print('Packaged checks complete. Source comparison skipped.')
    sys.exit(0)

# Independently reconstruct LV95 coordinates from packaged vertices and compare
# against first 24 source polygons in each measured surface class. This catches
# axis swaps, sign errors, wrong origin, ordering and serialization mistakes.
ns = {'g': 'http://www.opengis.net/gml', 'b': 'http://www.opengis.net/citygml/building/2.0'}
samples = {'walls': [], 'roofs': []}
with zipfile.ZipFile(cache_dir()/'buildings-1164-21.citygml.zip') as archive:
    with archive.open(archive.namelist()[0]) as stream:
        for _, element in ET.iterparse(stream, events=['end']):
            name = {'{%s}WallSurface' % ns['b']: 'walls', '{%s}RoofSurface' % ns['b']: 'roofs'}.get(element.tag)
            if name and len(samples[name]) < 24:
                for polygon in element.findall('.//g:Polygon', ns):
                    if len(samples[name]) >= 24:
                        break
                    text = polygon.find('./g:exterior/g:LinearRing/g:posList', ns).text
                    coordinates = list(map(float, text.split()))
                    samples[name].append(coordinates[:9])
            if all(len(s) == 24 for s in samples.values()):
                break
for name, polygons in samples.items():
    assert len(polygons) == 24
    values = decoded[name]
    for index, source in enumerate(polygons):
        for vertex in range(3):
            cursor = index*9 + vertex*3
            reconstructed = [values[cursor] + 2561200, 1204500-values[cursor+2], values[cursor+1]+429]
            expected = source[vertex*3:vertex*3+3]
            assert all(abs(a-b) < .001 for a,b in zip(reconstructed, expected)), (name, index, reconstructed, expected)
print(f'PASS: {manifest["count"]} source objects, {len(ids)} unique rendered building IDs, {triangles} triangles; binary ranges, finite LV95 extent, bounds, and 144 source vertices verified.')
