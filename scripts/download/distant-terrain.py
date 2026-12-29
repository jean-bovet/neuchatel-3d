"""Cache only the compact regional overview, then export measured far terrain."""
import json
from raw_cache import cache_dir
from pathlib import Path
import numpy as np
import rasterio
import shapely
from shapely.geometry import Polygon
from rasterio.windows import from_bounds, transform

ROOT=Path(__file__).resolve().parents[2]
URL='https://data.geo.admin.ch/ch.swisstopo.swissaltiregio/swissaltiregio/swissaltiregio_2056_5728.tif'
CACHE=cache_dir('distant')/'swissaltiregio-320m.tif'
OUT=ROOT/'public/data'
ORIGIN=[2561200,1204500,429]

if not CACHE.exists():
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif'):
        # Explicit factor-32 overview. Entire overview <10MB uncompressed;
        # GDAL cannot accidentally read the 10GB native raster through this handle.
        with rasterio.open(URL,OVERVIEW_LEVEL='3') as src:
            assert all(319<r<321 for r in src.res),src.res
            window=from_bounds(2480000,1060000,2700000,1280000,src.transform).round_offsets().round_lengths()
            heights=src.read(1,window=window)
            profile=src.profile.copy()
            profile.update(width=heights.shape[1],height=heights.shape[0],transform=transform(window,src.transform),compress='deflate')
            CACHE.parent.mkdir(parents=True,exist_ok=True)
            with rasterio.open(CACHE,'w',**profile) as dst:dst.write(heights,1)
with rasterio.open(CACHE) as src:
    heights=src.read(1);tx=src.transform
    valid=np.isfinite(heights)&(heights>-500)&(heights<10000)
    assert valid.mean()>.95,'Unexpected missing data coverage'
    heights=np.where(valid,heights,-9999).astype('<f4')
    rows,columns=heights.shape
    assert heights.size<500000
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'distant-heights.bin').write_bytes(heights.tobytes())
    geography=json.loads((OUT/'geography.json').read_text())
    assert geography['origin']==ORIGIN
    lake=max((Polygon(ring) for ring in geography['water']),key=lambda p:p.area)
    assert lake.is_valid and 210e6<lake.area<220e6
    # The overview keeps one 10 m sample of each 320 m cell, not its mean, and
    # not the one in the middle. Compared with the full raster, the samples around
    # Neuchâtel lie 129 m west and 119 m north of the middle. The
    # place varies by up to 75 m between the blocks of the raster.
    x=tx.c+tx.a*(np.arange(columns)+.5)-ORIGIN[0]-129
    z=ORIGIN[1]-(tx.f+tx.e*(np.arange(rows)+.5))-119
    xx,zz=np.meshgrid(x,z)
    water_mask=shapely.contains_xy(lake.buffer(8),xx,zz).astype('uint8')
    (OUT/'distant-water-mask.bin').write_bytes(water_mask.tobytes())
    manifest={'origin':ORIGIN,'terrain':{'minX':float(x[0]),'minZ':float(z[0]),'width':(columns-1)*tx.a,'depth':(rows-1)*-tx.e,'columns':columns,'rows':rows,'heightsUrl':'/data/distant-heights.bin','heightType':'float32-le','datum':'LN02','nodata':-9999,'spacingX':tx.a,'spacingZ':-tx.e},'source':URL,'sourceDataset':'swissALTIRegio','sourceOverview':32,'attribution':'© swisstopo','acquired':'2026-12-15','validSamples':int(valid.sum()),'minHeight':float(heights[valid].min()),'maxHeight':float(heights[valid].max())}
    manifest['terrain'].update(waterMaskUrl='/data/distant-water-mask.bin',waterMaskType='uint8',waterMaskBufferMetres=8,lakeBounds=list(lake.bounds))
    manifest['terrain'].update(datumScope='Switzerland and Liechtenstein only',outsideDatum='Original source vertical datums preserved; not transformed to LN02')
    manifest['sourceCreditsUrl']='/data/REGIONAL_CREDITS.txt'
    manifest['waterMaskSource']='Largest actual OpenStreetMap lake polygon in geography.json; © OpenStreetMap contributors, ODbL'
    # scripts/funicular-line.py adds the hill of the Chaumont funicular again.
    (OUT/'distant-terrain.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps(manifest));print('binary bytes',(OUT/'distant-heights.bin').stat().st_size,'cached bytes',CACHE.stat().st_size)
