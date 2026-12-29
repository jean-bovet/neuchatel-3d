"""Resample local swissALTI3D 2 m tiles on an LV95 grid snapped to city cell boundaries."""
import sys, json, pathlib, rasterio, numpy as np
from download.raw_cache import cache_dir
name, *bounds = sys.argv[1:]
x,z,w,h = map(int,bounds)
assert x%20==z%20==10 and w%20==h%20==0
X,Z=np.meshgrid(np.arange(x,x+w+1,2),np.arange(z,z+h+1,2))
E,N=2561200+X,1204500-Z
height=np.full(X.shape,np.nan)
for e in np.unique(E//1000):
 for n in np.unique((N-1)//1000):
  source=next(cache_dir().glob(f'swissalti3d_*_{e}-{n}_2_2056_5728.tif'))
  with rasterio.open(source) as tif:
   mask=(E//1000==e)&((N-1)//1000==n)
   a=tif.read(1)
   i,j=rasterio.transform.rowcol(tif.transform,E[mask],N[mask])
   height[mask]=a[i,j]
assert height.min()>400 and height.max()<850
tile=dict(minX=x,minZ=z,width=w,depth=h,columns=X.shape[1],rows=X.shape[0],heights=height.ravel().round(2).tolist())
pathlib.Path('public/data/'+name+'.json').write_text(json.dumps(tile,separators=(',',':')))
