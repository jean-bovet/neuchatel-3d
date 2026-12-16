"""Check exact source ranges, coverage and extracted facade plane consistency."""
import json,hashlib
from pathlib import Path
import numpy as np
p=Path('public/data');m=json.loads((p/'buildings-manifest.json').read_text());d=json.loads((p/'landmarks.json').read_text());raw=(p/'buildings.bin').read_bytes()
assert d['binarySha256']==hashlib.sha256(raw).hexdigest()
assert d['origin']==[2561200,1204500,429]
for kind,mesh in m['meshes'].items():
    end=0
    for b in m['buildings']:
        r=b['meshes'][kind];assert r['firstVertex']==end and r['vertexCount']%3==0;end+=r['vertexCount']
    assert end*3==mesh['positions']['count']
assert {b['key'] for b in d['landmarks']}=={'collegiale','chateau','prisons'}
for b in d['landmarks']:
    original=next(x for x in m['buildings'] if x['id']==b['id']);assert b['meshes']==original['meshes']
    assert len(b['facades'])>10
    for f in b['facades']:
        n=np.array(f['normal']);u=np.array(f['tangent']);p0=np.array(f['p0']);tri=np.array(f['triangles'])
        assert abs(n@n-1)<1e-5 and abs(n@u)<1e-5 and f['maxY']>=f['minY']
        # Grouping permits centimetric survey/rounding variation, not invented planes.
        assert np.max(abs((tri-p0)@n))<.2
print('PASS: contiguous complete source ranges, unchanged binary, landmark IDs and measured facade planes')
