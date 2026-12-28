"""Independent point-wise tests of shore-distance encoding and raster orientation."""
import json
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon,Point

ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'public/data/shore-distance.json').read_text())
pixels=np.fromfile(ROOT/'public/data/shore-distance.bin',dtype='uint8').reshape(d['rows'],d['columns'],2)
field,depth=pixels[:,:,0],pixels[:,:,1]
source=json.loads((ROOT/'public/data/geography.json').read_text())
lake=max((Polygon(ring) for ring in source['water']),key=lambda p:p.area)
assert d['origin']==source['origin'] and d['maxDistance']==150
assert pixels.shape==(1024,1024,2) and pixels.nbytes==2097152
assert d['bounds']=={'minX':-3000,'minZ':-2500,'width':6000,'depth':5000}
assert d['dataUrl']=='/data/shore-distance.bin'
water_count=transition_count=0
for row in range(0,1024,23):
    for column in range(0,1024,19):
        x=-3000+(column+.5)*6000/1024;z=-2500+(row+.5)*5000/1024
        p=Point(x,z);water=lake.contains(p)
        expected=round(min(150,lake.boundary.distance(p))/150*255) if water else 0
        assert int(field[row,column])==expected,(row,column,expected,int(field[row,column]))
        if not water: assert depth[row,column]==0
        water_count+=water;transition_count+=0<expected<255
assert water_count>500 and transition_count>5
# Northern edge is land while southern central lake is far from shore.
assert field[0,512]==0 and field[1000,512]==255
assert d['maxDepth']==12 and d['fallbackSamples']==5
# Independent 1 m cell readings (LV95 south-west corner, LN02 bed height).
for east,north,height in [(2563997,1206011,427.6962),(2564050,1205820,423.21399),
                          (2559357,1203340,419.44501),(2561197,1202300,314.78448)]:
    col=int((east+.5-2558200)*1024/6000)
    row=int((1207000-north-.5)*1024/5000)
    assert depth[row,col]==round(min(12,429-height)*255/12),(row,col)
print('PASS: RG8 distance, surveyed depth, pixel centres, orientation, land mask and clamping')
