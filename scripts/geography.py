"""Rebuild compact measured terrain/OSM geography. Run with .venv/bin/python.
Sources: swissALTI3D (swisstopo open data), OpenStreetMap (ODbL).
No runtime network access is needed by the viewer.
"""
import json, pathlib, concurrent.futures
import requests, numpy as np, rasterio
import shapely
from shapely.geometry import Polygon
from rasterio.merge import merge
from pyproj import Transformer
from map_json import dumps
from download.raw_cache import cache_dir

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = cache_dir(); RAW.mkdir(parents=True, exist_ok=True)
OUT = ROOT/'public/data'; OUT.mkdir(parents=True, exist_ok=True)
ORIGIN = [2561200,1204500,429]
session = requests.Session()
session.headers['User-Agent'] = 'Neuchatel3D-local-research/0.1'

def cached(url, path, params=None):
    if not path.exists():
        r=session.get(url,params=params,timeout=120); r.raise_for_status(); path.write_bytes(r.content)
    return path

def terrain():
    path=cached('https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items', RAW/'terrain-catalog.json', {'bbox':'6.88,46.97,6.97,47.025','limit':100})
    features=json.loads(path.read_text())['features']
    # Select newest available 2m tile for each kilometre square.
    assets={}
    for f in sorted(features,key=lambda f:f['id']):
        for k,a in f['assets'].items():
            if k.endswith('_2_2056_5728.tif'):
                cell=k.split('_')[2]
                e,n=map(int,cell.split('-'))
                if 2558<=e<=2564 and 1202<=n<=1207: assets[cell]=(a['href'],RAW/k)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        paths=list(pool.map(lambda a:cached(*a),assets.values()))
    datasets=[rasterio.open(p) for p in paths]
    arr,tx=merge(datasets,res=20,bounds=(2558200,1202000,2564200,1207000))
    for d in datasets:d.close()
    h=arr[0]; h=np.where((h < 0)|(h>3000),429,h)
    # Pixel centers, row-major north to south.
    return {'minX':tx.c+tx.a/2-ORIGIN[0],'minZ':ORIGIN[1]-(tx.f+tx.e/2),'width':(h.shape[1]-1)*20,'depth':(h.shape[0]-1)*20,'columns':h.shape[1],'rows':h.shape[0],'heights':np.round(h,2).ravel().tolist(),'datum':'LN02','resolution':20,'source':'swissALTI3D 2m sampled at 20m','assets':[p.name for p in paths]}

def osm():
    path=RAW/'osm-geography.json'
    if not path.exists():
        query='[out:json][timeout:120];(way[highway](46.975,6.89,47.02,6.97);way[railway=rail](46.975,6.89,47.02,6.97);way[leisure=park](46.975,6.89,47.02,6.97);way[natural=water](46.975,6.89,47.02,6.97);relation[water=lake](46.975,6.89,47.02,6.97););out geom;'
        for host in ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']:
            try:
                r=session.post(host,data={'data':query},timeout=150);r.raise_for_status();path.write_bytes(r.content);break
            except requests.RequestException as e:print(e,flush=True)
        if not path.exists():raise RuntimeError('OSM download failed')
    data=json.loads(path.read_text()); project=Transformer.from_crs(4326,2056,always_xy=True)
    def points(geometry):
        return [[round(e-ORIGIN[0],2),round(ORIGIN[1]-n,2)] for e,n in [project.transform(p['lon'],p['lat']) for p in geometry]]
    roads=[];parks=[];water=[];rails=[];rail_features=[]
    for el in data['elements']:
        tags=el.get('tags',{}); geom=el.get('geometry',[])
        structure={k:tags.get(k,'') for k in ['bridge','tunnel','layer']}
        if 'highway' in tags and geom:roads.append({'id':el['id'],'kind':tags['highway'],'points':points(geom),'name':tags.get('name',''),**structure})
        elif tags.get('railway')=='rail' and geom:
            p=points(geom)
            rails.append(p)
            rail_features.append({'id':el['id'],'points':p,**structure})
        elif tags.get('leisure')=='park' and geom:parks.append(points(geom))
        elif tags.get('natural')=='water' and geom:water.append(points(geom))
        elif el['type']=='relation' and tags.get('water')=='lake':
            segments=[points(m['geometry']) for m in el.get('members',[]) if m.get('role')=='outer' and m.get('geometry')]
            while segments:
                ring=segments.pop()
                while segments and ring[0]!=ring[-1]:
                    found=False
                    for i,s in enumerate(segments):
                        if ring[-1]==s[0]:ring.extend(s[1:]);segments.pop(i);found=True;break
                        if ring[-1]==s[-1]:ring.extend(s[-2::-1]);segments.pop(i);found=True;break
                    if not found:break
                water.append(ring)
    return {'roads':roads,'parks':parks,'water':water,'rails':rails,'railFeatures':rail_features}

def terrain_core(coarse,lake):
    """Sample measured 2m cells bilinearly at exact 4m local grid nodes."""
    min_x,min_z,width,depth=-990,-990,2000,1600
    columns,rows=501,401
    xs=ORIGIN[0]+min_x+np.arange(columns)*4
    ns=ORIGIN[1]-(min_z+np.arange(rows)*4)
    bounds=(xs[0]-4,ns[-1]-4,xs[-1]+4,ns[0]+4)
    datasets=[rasterio.open(RAW/name) for name in coarse['assets']]
    arr,tx=merge(datasets,res=2,bounds=bounds)
    for dataset in datasets:dataset.close()
    h=arr[0].astype(np.float64)
    # Source pixel centers, fractional indices at each destination node.
    cx=(xs-tx.c)/tx.a-.5;rz=(ns-tx.f)/tx.e-.5
    ci=np.floor(cx).astype(int);ri=np.floor(rz).astype(int)
    fx=cx-ci;fz=rz-ri
    north=h[ri[:,None],ci[None,:]]*(1-fx)+h[ri[:,None],ci[None,:]+1]*fx
    south=h[ri[:,None]+1,ci[None,:]]*(1-fx)+h[ri[:,None]+1,ci[None,:]+1]*fx
    samples=north*(1-fz[:,None])+south*fz[:,None]
    assert np.isfinite(samples).all() and samples.min()>400 and samples.max()<1000
    xx,zz=np.meshgrid(xs-ORIGIN[0],ORIGIN[1]-ns)
    return {'minX':min_x,'minZ':min_z,'width':width,'depth':depth,'columns':columns,'rows':rows,'heights':np.round(samples,2).ravel().tolist(),'datum':'LN02','resolution':4,'source':'swissALTI3D 2m bilinearly sampled at exact 4m nodes','assets':coarse['assets'],'waterMask':shapely.contains_xy(lake.buffer(8),xx,zz).ravel().tolist(),'waterMaskBufferMetres':8}

if __name__=='__main__':
    cached('https://wms.geo.admin.ch/', OUT/'orthophoto-4k.jpg', {'SERVICE':'WMS','VERSION':'1.3.0','REQUEST':'GetMap','LAYERS':'ch.swisstopo.swissimage','STYLES':'','CRS':'EPSG:2056','BBOX':'2558200,1202000,2564200,1207000','WIDTH':4096,'HEIGHT':3413,'FORMAT':'image/jpeg'})
    terrain_data=terrain()
    osm_data=osm()
    lake=max((Polygon(p) for p in osm_data['water']),key=lambda p:p.area)
    # Rendering-only lake mask: retain measured heights, which include the
    # acquisition-date water level rather than bathymetry. Buffer avoids
    # raster-edge triangles protruding through the nominal viewer lake plane.
    xs=terrain_data['minX']+np.arange(terrain_data['columns'])*20
    zs=terrain_data['minZ']+np.arange(terrain_data['rows'])*20
    xx,zz=np.meshgrid(xs,zs)
    terrain_data['waterMask']=shapely.contains_xy(lake.buffer(8),xx,zz).ravel().tolist()
    terrain_data['waterMaskBufferMetres']=8
    (OUT/'terrain.json').write_text(json.dumps({'origin':ORIGIN,'terrain':terrain_data},separators=(',',':')))
    core=terrain_core(terrain_data,lake)
    (OUT/'terrain-core.json').write_text(dumps({'origin':ORIGIN,'terrain':core}))
    geo={'origin':ORIGIN,'terrain':terrain_data,**osm_data}
    (OUT/'geography.json').write_text(dumps(geo))
    print('Saved geography:',len(geo['terrain']['heights']),'terrain samples,',len(geo['roads']),'roads,',len(geo['water']),'water rings',flush=True)
