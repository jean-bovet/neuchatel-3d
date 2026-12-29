"""Convert measured swissBUILDINGS3D CityGML triangle surfaces to local metres.

No geographic approximations or procedural replacement geometry is introduced.
Run with --source CITYGML.zip, then ground-walls.mjs, then --roof-cache DIR.
"""
import argparse
import collections
import array
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile

ORIGIN = [2561200, 1204500, 429]
DEST = Path('public/data/buildings.json')
NS = {'g': 'http://www.opengis.net/gml', 'b': 'http://www.opengis.net/citygml/building/2.0'}

def linear(rgb):
    return [round(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4, 5) for c in rgb]

def palette(identifier):
    seed = hashlib.sha256(identifier.encode()).digest()
    variation = (seed[1] / 255 - .5) * .10
    wall = linear([.79 + variation, .73 + variation, .60 + variation])
    roof = linear([.40 + variation, .43 + variation, .43 + variation] if seed[0] < 102 else [.56 + variation, .34 + variation, .24 + variation])
    return {'walls': wall, 'roofs': roof}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--source', type=Path, help='Rebuild geometry from CityGML')
    mode.add_argument('--roof-cache', type=Path, help='Refresh roof colours on grounded geometry')
    args = parser.parse_args()
    if args.roof_cache:
        from roof_materials import recolor
        manifest = json.loads(DEST.with_name('buildings-manifest.json').read_text())
        path = DEST.with_suffix('.bin')
        binary = bytearray(path.read_bytes())
        recolor(manifest, binary, args.roof_cache, palette, linear)
        # Landmark ranges refer to this exact binary, including the colour bytes.
        landmarks = DEST.with_name('landmarks.json')
        data = json.loads(landmarks.read_text())
        data['binarySha256'] = hashlib.sha256(binary).hexdigest()
        path.write_bytes(binary)
        landmarks.write_text(json.dumps(data, separators=(',', ':')))
        return
    positions = {'walls': [], 'roofs': []}
    colors = {'walls': [], 'roofs': []}
    metadata = []
    counts = collections.Counter()
    buildings = 0
    with zipfile.ZipFile(args.source) as archive:
        with archive.open(archive.namelist()[0]) as stream:
            for _, element in ET.iterparse(stream, events=['end']):
                if element.tag != '{%s}Building' % NS['b']:
                    continue
                buildings += 1
                identifier = element.attrib['{%s}id' % NS['g']]
                tint = palette(identifier)
                bounds = [float('inf')] * 3 + [float('-inf')] * 3
                starts = {kind: len(positions[kind]) // 3 for kind in positions}
                for kind, tag in [('walls', 'WallSurface'), ('roofs', 'RoofSurface')]:
                    for surface in element.findall('.//b:' + tag, NS):
                        for polygon in surface.findall('.//g:Polygon', NS):
                            ring = polygon.find('./g:exterior/g:LinearRing/g:posList', NS)
                            if ring is None:
                                continue
                            v = list(map(float, ring.text.split()))
                            pts = [v[i:i+3] for i in range(0, len(v), 3)]
                            if pts[0] == pts[-1]:
                                pts.pop()
                            counts[len(pts)] += 1
                            if len(pts) != 3:
                                raise ValueError('Source is not triangulated: %s vertices' % len(pts))
                            for e, n, h in pts:
                                point = [round(e-ORIGIN[0], 3), round(h-ORIGIN[2], 3), round(ORIGIN[1]-n, 3)]
                                positions[kind].extend(point)
                                colors[kind].extend(tint[kind])
                                for axis, value in enumerate(point):
                                    bounds[axis] = min(bounds[axis], value)
                                    bounds[axis+3] = max(bounds[axis+3], value)
                if bounds[0] != float('inf'):
                    metadata.append({'id': identifier, 'bounds': bounds, 'meshes': {kind: {'firstVertex': starts[kind], 'vertexCount': len(positions[kind]) // 3 - starts[kind]} for kind in positions}})
                element.clear()
    result = {k: {'positions': p, 'colors': colors[k]} for k, p in positions.items()}
    result.update(buildings=metadata, colorSpace='linear-srgb')
    result.update(count=buildings, origin=ORIGIN, source='swissBUILDINGS3D 3.0 Beta, 2023 tile 1164-21', attribution='© swisstopo')
    DEST.parent.mkdir(parents=True, exist_ok=True)
    manifest = {key: value for key, value in result.items() if key not in positions}
    manifest['meshes'] = {}
    binary = bytearray()
    for kind in positions:
        mesh = {}
        binary.extend(b'\0' * ((-len(binary)) % 4))
        values = array.array('f', positions[kind])
        import sys
        if sys.byteorder != 'little':
            values.byteswap()
        mesh['positions'] = {'offset': len(binary), 'count': len(values)}
        binary.extend(values.tobytes())
        mesh['colors'] = {'offset': len(binary), 'count': len(colors[kind])}
        binary.extend(bytes(round(max(0, min(1, value)) * 255) for value in colors[kind]))
        manifest['meshes'][kind] = mesh
    DEST.with_suffix('.bin').write_bytes(binary)
    manifest_path = DEST.with_name('buildings-manifest.json')
    manifest_path.write_text(json.dumps(manifest, separators=(',', ':')))
    print({'buildings': buildings, 'polygons': dict(counts), 'binary_bytes': len(binary), 'manifest_bytes': manifest_path.stat().st_size})

if __name__ == '__main__':
    main()
