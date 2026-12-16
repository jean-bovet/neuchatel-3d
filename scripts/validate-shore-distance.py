"""Independent point-wise tests of shore-distance encoding and raster orientation."""
import json
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon,Point

ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'public/data/shore-distance.json').read_text())
field=np.fromfile(ROOT/'public/data/shore-distance.bin',dtype='uint8').reshape(d['rows'],d['columns'])
source=json.loads((ROOT/'public/data/geography.json').read_text())
lake=max((Polygon(ring) for ring in source['water']),key=lambda p:p.area)
assert d['origin']==source['origin'] and d['maxDistance']==150
assert d['minX']==-3000 and d['minZ']==-2500 and d['width']==6000 and d['depth']==5000
assert field.shape==(1024,1024) and field.nbytes==1048576
assert d['bounds']=={'minX':-3000,'minZ':-2500,'width':6000,'depth':5000}
assert d['dataUrl']=='/data/shore-distance.bin'
water_count=transition_count=0
for row in range(0,1024,23):
    for column in range(0,1024,19):
        x=d['minX']+(column+.5)*d['width']/d['columns'];z=d['minZ']+(row+.5)*d['depth']/d['rows']
        p=Point(x,z);water=lake.contains(p)
        expected=round(min(150,lake.boundary.distance(p))/150*255) if water else 0
        assert int(field[row,column])==expected,(row,column,expected,int(field[row,column]))
        water_count+=water;transition_count+=0<expected<255
assert water_count>500 and transition_count>5
# Northern edge is land while southern central lake is far from shore.
assert field[0,512]==0 and field[1000,512]==255
assert 'not bathymetry' in d['purpose']
print('PASS: shoreline-distance pixel centers, north/south orientation, land mask, clamping and exact sampled geometric distances')
