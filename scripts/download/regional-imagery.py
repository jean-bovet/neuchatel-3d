"""Cache official SWISSIMAGE for the measured regional terrain context."""
from pathlib import Path
from raw_cache import cache_dir
import urllib.request
import urllib.parse
import shutil
import concurrent.futures
import numpy as np
import rasterio

ROOT=Path(__file__).resolve().parents[2]
PARAMS={'SERVICE':'WMS','VERSION':'1.3.0','REQUEST':'GetMap','LAYERS':'ch.swisstopo.swissimage','STYLES':'','CRS':'EPSG:2056','BBOX':'2550000,1195000,2570000,1215000','WIDTH':'4096','HEIGHT':'4096','FORMAT':'image/jpeg'}
URL='https://wms.geo.admin.ch/?'+urllib.parse.urlencode(PARAMS)
OUT=ROOT/'public/data/regional-orthophoto.jpg'
if __name__=='__main__':
    if not OUT.exists():
        OUT.parent.mkdir(parents=True,exist_ok=True)
        temporary=OUT.with_suffix('.jpg.part')
        # The single20km WMS render can time out; four matching pixel grids
        # retain the exact desired resolution and extent with smaller requests.
        bounds=[(2550000,1205000,2560000,1215000),(2560000,1205000,2570000,1215000),(2550000,1195000,2560000,1205000),(2560000,1195000,2570000,1205000)]
        cache=cache_dir('regional-imagery');cache.mkdir(parents=True,exist_ok=True)
        def tile(item):
            index,bbox=item;path=cache/f'{index}.jpg'
            if not path.exists():
                params={**PARAMS,'BBOX':','.join(map(str,bbox)),'WIDTH':'2048','HEIGHT':'2048'}
                with urllib.request.urlopen('https://wms.geo.admin.ch/?'+urllib.parse.urlencode(params),timeout=180) as response,path.open('wb') as stream:shutil.copyfileobj(response,stream)
            with rasterio.open(path) as dataset:return dataset.read()
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:tiles=list(pool.map(tile,enumerate(bounds)))
        image=np.concatenate([np.concatenate(tiles[:2],axis=2),np.concatenate(tiles[2:],axis=2)],axis=1)
        assert image.shape==(3,4096,4096)
        with rasterio.open(temporary,'w',driver='JPEG',height=4096,width=4096,count=3,dtype='uint8',QUALITY=92) as dataset:dataset.write(image)
        if not temporary.read_bytes().startswith(b'\xff\xd8'):raise ValueError('WMS did not return a JPEG')
        temporary.replace(OUT)
    print(URL)
    print(OUT.name,OUT.stat().st_size,'bytes')
