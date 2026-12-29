"""Build RG8 from mapped shore distance and swissBATHY3D. Pass the external ASC directory."""
import json
import sys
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
# ESRI rows start at the north edge. Sample the 1 m cell containing each texel centre.
east,north,level=source['origin']
bed=np.full(field.shape,np.nan)
for e,top in enumerate([1203,1204,1204,1204,1205,1206,1206],start=2558):
    for n in range(1202,top+1):
        path=Path(sys.argv[1])/f'swissBATHY3D_CHLV95_LN02_{e}_{n}.asc'
        with path.open() as f:
            header=dict(f.readline().split() for _ in range(6))
            assert header==dict(ncols='1000',nrows='1000',xllcorner=str(e*1000),
                                yllcorner=str(n*1000),cellsize='1',nodata_value='-9999'),path
            tile=np.loadtxt(f)
        assert tile.shape==(1000,1000)
        i=np.floor(east+x).astype(int)-1000*e
        j=1000*n+999-np.floor(north-z).astype(int)
        cols=(i>=0)&(i<1000)
        lines=(j>=0)&(j<1000)
        bed[np.ix_(lines,cols)]=tile[np.ix_(j[lines],i[cols])]
missing=water&(~np.isfinite(bed)|(bed==-9999))
assert missing.sum()==5, 'Check survey coverage against the mapped shore'
# Approximate only the missing centres from the old visual distance scale.
metres=np.where(missing,distance/5,level-bed)
max_depth=12
green=np.rint(np.clip(np.where(water,metres,0),0,max_depth)*255/max_depth).astype('uint8')
pixels=np.stack((field,green),axis=-1)
(OUT/'shore-distance.bin').write_bytes(pixels.tobytes())
manifest={
    'origin':source['origin'],'columns':columns,'rows':rows,
    'bounds':dict(minX=min_x,minZ=min_z,width=width,depth=depth),
    'dataUrl':'/data/shore-distance.bin','maxDistance':max_distance,'maxDepth':max_depth,
    'encoding':'RG8 normalized: R * maxDistance, G * maxDepth in metres. Land = (0,0).',
    'sampling':'Pixel centres west to east, rows north to south, flipY=false',
    'distance':'Largest lake polygon in geography.json © OpenStreetMap contributors, ODbL 1.0',
    'depth':'swissBATHY3D 2020 © swisstopo, below 429 m LN02. Missing water samples use distance / 5.',
    'fallbackSamples':int(missing.sum())
}
(OUT/'shore-distance.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
print('Saved',pixels.nbytes,'bytes;',int(water.sum()),'water pixels;',int(missing.sum()),'missing')
