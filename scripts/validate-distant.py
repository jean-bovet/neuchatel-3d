"""Check regional source fidelity; LN02 applies only within Switzerland/Liechtenstein."""
from pathlib import Path
from download.raw_cache import cache_dir
import json
import numpy as np
import rasterio
from pyproj import Transformer
import shapely
from shapely.geometry import Polygon

ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'public/data/distant-terrain.json').read_text());t=d['terrain']
h=np.fromfile(ROOT/'public/data/distant-heights.bin',dtype='<f4').reshape(t['rows'],t['columns'])
assert d['origin']==[2561200,1204500,429] and t['datum']=='LN02'
assert t['datumScope']=='Switzerland and Liechtenstein only'
assert 'not transformed to LN02' in t['outsideDatum']
assert d['sourceCreditsUrl']=='/data/REGIONAL_CREDITS.txt'
credits=(ROOT/'public/data/REGIONAL_CREDITS.txt').read_text()
assert all(credit in credits for credit in ['Tarquini','10.13127/tinitaly/1.1','DGM Österreich','Bayerische Vermessungsverwaltung','dl-de/by-2-0','RGEAlti'])
assert h.size<500000 and np.isfinite(h).all()
assert 180<h.min()<440 and 4500<h.max()<4900
mask=np.fromfile(ROOT/'public/data/distant-water-mask.bin',dtype='uint8').reshape(h.shape)
assert set(np.unique(mask))=={0,1} and 1800<mask.sum()<2500
geography=json.loads((ROOT/'public/data/geography.json').read_text())
lake=max((Polygon(ring) for ring in geography['water']),key=lambda p:p.area)
xx,zz=np.meshgrid(t['minX']+np.arange(t['columns'])*t['spacingX'],t['minZ']+np.arange(t['rows'])*t['spacingZ'])
assert np.array_equal(mask,shapely.contains_xy(lake.buffer(8),xx,zz).astype('uint8'))
assert t['waterMaskBufferMetres']==8 and t['lakeBounds']==list(lake.bounds)
assert h[mask.astype(bool)].max()>429,'Measured lake heights must not be lowered in the source asset'
with rasterio.open(cache_dir('distant')/'swissaltiregio-320m.tif') as src:
    assert np.array_equal(h,src.read(1)), 'Export must preserve source overview values'
    assert abs(t['minX']-(src.transform.c+src.transform.a/2-2561200-129))<1e-6
    assert abs(t['minZ']-(1204500-src.transform.f-src.transform.e/2-119))<1e-6
    assert abs(t['width']-(src.width-1)*src.res[0])<1e-6
    assert abs(t['depth']-(src.height-1)*src.res[1])<1e-6
    project=Transformer.from_crs(4326,2056,always_xy=True)
    controls=[('lake',6.96,46.96,425,435),('Chaumont',6.974,47.034,1000,1250),('Jungfrau',7.9626,46.5369,3800,4400),('MontBlanc',6.865,45.8326,4400,5000)]
    for name,lon,lat,lo,hi in controls:
        e,n=project.transform(lon,lat);value=float(next(src.sample([(e,n)]))[0]);assert lo<value<hi,(name,value)
print('PASS: regional source fidelity, explicit CH/LI-only LN02 scope and foreign native-datum notice, complete credits, pixel transform, all473344 valid samples, geographic controls and lake mask')
