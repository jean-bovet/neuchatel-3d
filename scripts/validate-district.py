"""Verify placement, mapped-paving exclusions and measured triangle ownership."""
import json, math
from pathlib import Path
import numpy as np
import rasterio
from shapely.geometry import LineString,Point

root=Path(__file__).resolve().parents[1]/'public/data'
def load(name):
    return json.loads((root/name).read_text())
data=load('district.json')
hill=load('hill.json')
with rasterio.open(root/'hill-paving.png') as src:
    mask=src.read(1)
def material(x,z):
    return mask[int((-94-z)*16),int((x+262)*16)]
for x,z,r in data['trees']:
    assert material(x,z) in (0,16) and .9<r<7
    for f in hill['flights']:
        assert LineString(f['points']).distance(Point(x,z))>f['width']/2+.44
for x,z in data['shrubs']:
    assert material(x,z)==16
manifest=load('buildings-manifest.json')
rows={b['id']:b['meshes']['walls'] for b in manifest['buildings']}
spec=manifest['meshes']['walls']['positions']
vertices=np.fromfile(root/'buildings.bin','<f4',offset=spec['offset'],count=spec['count']).reshape(-1,3)
seen=set()
for house in data['houses']:
    row=rows[house['id']]
    for chart in house['charts']:
        nx,nz=chart['n']
        assert abs(math.hypot(nx,nz)-1)<.001
        for i in chart['triangles']:
            assert i%3==0 and row['firstVertex']<=i<row['firstVertex']+row['vertexCount'] and i not in seen
            seen.add(i)
        a=vertices[chart['triangles'][0]]
        for x,y,z,*rest in chart['windows']+chart['doors']:
            assert abs((x-a[0])*nx+(z-a[2])*nz)<.12
print('PASS: trees clear of paving and stairs, shrubs on planting beds, unique façade triangles and coplanar fittings')
