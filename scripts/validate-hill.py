"""Check the district against the original core boundary and mapped steps."""
from download.raw_cache import cache_dir
import json
from pathlib import Path
import numpy as np
import rasterio

root=Path(__file__).resolve().parents[1]
out=root/'public/data'
hill=json.loads((out/'hill.json').read_text())
core=json.loads((out/'terrain-core.json').read_text())['terrain']
grid=np.array(core['heights']).reshape(core['rows'],core['columns'])-429
relief=np.fromfile(out/'hill-heights.bin','<u2').reshape(hill['rows'],hill['columns'])/1000
assert relief.min()>0 and relief.max()<65
for side in (0,-1):
    x0=(hill['minX']-core['minX'])//4
    z0=(hill['minZ']-core['minZ'])//4
    patch=grid[z0:z0+hill['depth']//4+1,x0:x0+hill['width']//4+1]
    for small,big in [(patch[side,:],relief[side,:]),(patch[:,side],relief[:,side])]:
        expected=np.interp(np.arange(len(big)),np.arange(len(small))*8,small)
        assert np.max(np.abs(expected-big))<.00051
ways={w['id']:w.get('tags',{}) for w in json.loads((cache_dir()/'osm-geography.json').read_text())['elements'] if w['type']=='way'}
assert len(hill['flights'])==11 and len(hill['walls'])==10
for f in hill['flights']:
    source=ways[f['id']]
    assert int(source['step_count'])==f['count'] and f['rail']==(source.get('handrail')=='yes')
    assert .12<abs(f['end']-f['start'])/f['count']<.2
    assert f['id'] in hill['replaced']
for a,b in zip(hill['flights'][:3],hill['flights'][1:4]):
    assert a['points'][-1]==b['points'][0] and a['end']==b['start']
with rasterio.open(out/'hill-paving.png') as src:
    mask=src.read(1)
    assert mask.shape==(hill['depth']*16,hill['width']*16)
    for x,z,kind in [(-208,-154,115),(-128,-205,147),(-175,-128,76),(-120,-208,16)]:
        assert mask[(hill['minZ']+hill['depth']-z)*16,(x-hill['minX'])*16]==kind
print('PASS: all four seams, source step counts, handrail tags, linked flights and paving orientation')
