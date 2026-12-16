"""Create a true shoreline-distance field for visual tint, never bathymetry."""
import json
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import Polygon

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/data'
source=json.loads((OUT/'geography.json').read_text())
assert source['origin']==[2561200,1204500,429]
lake=max((Polygon(ring) for ring in source['water']),key=lambda p:p.area)
assert lake.is_valid and 210e6<lake.area<220e6
min_x,min_z,width,depth=-3000,-2500,6000,5000
columns=rows=1024;max_distance=150
x=min_x+(np.arange(columns)+.5)*width/columns
z=min_z+(np.arange(rows)+.5)*depth/rows
xx,zz=np.meshgrid(x,z)
points=shapely.points(xx,zz)
water=shapely.contains_xy(lake,xx,zz)
# Segments farther than max_distance outside the texture cannot affect clamped
# values. Clip the actual boundary, preserving its exact geometry within range.
boundary=lake.boundary.intersection(shapely.box(min_x-max_distance,min_z-max_distance,min_x+width+max_distance,min_z+depth+max_distance))
distance=shapely.distance(points,boundary)
field=np.where(water,np.rint(np.minimum(distance,max_distance)/max_distance*255),0).astype('uint8')
(OUT/'shore-distance.bin').write_bytes(field.tobytes())
manifest={'origin':source['origin'],'minX':min_x,'minZ':min_z,'width':width,'depth':depth,'columns':columns,'rows':rows,'textureWidth':columns,'textureHeight':rows,'maxDistance':max_distance,'encoding':'uint8: metres = value / 255 * maxDistance; land = 0','sampling':'Pixel centers, row-major north to south (local Z increasing)','url':'/data/shore-distance.bin','source':'Largest actual OSM Lac de Neuchâtel polygon in geography.json','attribution':'© OpenStreetMap contributors','license':'ODbL-1.0','purpose':'Visual proximity-to-shore tint proxy only; not bathymetry, measured depth or water transparency data.'}
manifest.update(bounds={'minX':min_x,'minZ':min_z,'width':width,'depth':depth},dataUrl='/data/shore-distance.bin',textureInterpretation='Red normalized uint8, flipY=false; v=(localZ-minZ)/depth')
(OUT/'shore-distance.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
print('Saved',field.nbytes,'bytes;',int(water.sum()),'water pixels;',int(np.count_nonzero((field>0)&(field<255))),'transition pixels')
