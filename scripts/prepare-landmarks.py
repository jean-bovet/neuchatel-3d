"""Extract measured landmark facade planes; no new geometry is invented."""
import json, math, hashlib
from download.raw_cache import cache_dir
import urllib.request
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union
from pyproj import Transformer

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/data'
manifest=json.loads((OUT/'buildings-manifest.json').read_text())
binary=(OUT/'buildings.bin').read_bytes()
decoded={k:np.frombuffer(binary,dtype='<f4',offset=m['positions']['offset'],count=m['positions']['count']).reshape(-1,3) for k,m in manifest['meshes'].items()}
project=Transformer.from_crs(4326,2056,always_xy=True)
def outline(name):
    path=cache_dir()/f'{name}-osm.json'
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        way={'collegiale':31430244,'prisons':43138131}[name]
        urllib.request.urlretrieve(f'https://www.openstreetmap.org/api/0.6/way/{way}/full.json',path)
    data=json.loads(path.read_text())['elements']
    nodes={n['id']:n for n in data if n['type']=='node'}
    way=next(n for n in data if n['type']=='way')
    return Polygon([(e-2561200,1204500-n) for e,n in [project.transform(nodes[i]['lon'],nodes[i]['lat']) for i in way['nodes']]])

def footprint(b):
    r=b['meshes']['roofs'];p=decoded['roofs'][r['firstVertex']:r['firstVertex']+r['vertexCount']]
    return unary_union([Polygon(t[:,[0,2]]) for t in p.reshape(-1,3,3) if Polygon(t[:,[0,2]]).area>.001])

def facets(b):
    r=b['meshes']['walls'];p=decoded['walls'][r['firstVertex']:r['firstVertex']+r['vertexCount']].reshape(-1,3,3)
    groups={}
    for triangle in p:
        normal=np.cross(triangle[1]-triangle[0],triangle[2]-triangle[0]);length=np.linalg.norm(normal)
        if length<.001:continue
        normal/=length
        if abs(normal[1])>.035:continue
        normal[1]=0;normal/=np.linalg.norm(normal)
        d=float(np.dot(normal,triangle[0]));key=tuple(np.round(normal,3))+ (round(d,1),)
        if key not in groups:groups[key]={'normal':normal,'d':d,'triangles':[],'area':0}
        groups[key]['triangles'].append(triangle);groups[key]['area']+=float(length/2)
    result=[]
    for f in groups.values():
        if f['area']<2:continue
        normal=f['normal'];tangent=np.array([-normal[2],0,normal[0]]);points=np.concatenate(f['triangles']);u=points@tangent
        point=normal*f['d'];point[1]=float(points[:,1].min())
        result.append({'normal':normal.tolist(),'tangent':tangent.tolist(),'p0':point.tolist(),'minU':float(u.min()),'maxU':float(u.max()),'minY':float(points[:,1].min()),'maxY':float(points[:,1].max()),'area':f['area'],'triangles':np.round(f['triangles'],3).tolist()})
    return sorted(result,key=lambda f:-f['area'])

def main():
    outlines={name:outline(name) for name in ['collegiale','prisons']}
    selected={}
    for name,polygon in outlines.items():
        matches=[]
        for b in manifest['buildings']:
            bb=b['bounds'];cx=(bb[0]+bb[3])/2;cz=(bb[2]+bb[5])/2
            if polygon.distance(Polygon([(bb[0],bb[2]),(bb[3],bb[2]),(bb[3],bb[5]),(bb[0],bb[5])]))>2:continue
            fp=footprint(b);area=fp.intersection(polygon).area
            if area>10 and area/max(fp.area,.001)>.25:matches.append(b)
        selected[name]=matches
    selected['chateau']=[b for b in manifest['buildings'] if b['id']=='ID_1BFC9017-2B9C-4379-BF39-E4ECE40808BE']
    # The tiny OSM tower outline is part of a larger measured prison complex.
    selected['prisons']=[b for b in manifest['buildings'] if b['id']=='ID_02354E57-A65A-4CB6-A025-1C813E77E60A']
    result=[]
    for name,buildings in selected.items():
        for b in buildings:
            fp=footprint(b);coords=np.array(fp.convex_hull.exterior.coords);center=coords.mean(axis=0);cov=np.cov(coords.T);values,vectors=np.linalg.eigh(cov);axis=vectors[:,np.argmax(values)]
            result.append({'key':name,'id':b['id'],'bounds':b['bounds'],'meshes':b['meshes'],'cameraTarget':[float(fp.centroid.x),(b['bounds'][1]+b['bounds'][4])/2,float(fp.centroid.y)],'principalAxisXZ':axis.tolist(),'facades':facets(b)})
    output={'origin':manifest['origin'],'source':'swissBUILDINGS3D 3.0; landmark assignment intersects OSM ways31430244/43138131; castle main surveyed volume selected at official archive pin','binarySha256':hashlib.sha256(binary).hexdigest(),'landmarks':result}
    (OUT/'landmarks.json').write_text(json.dumps(output,separators=(',',':')))
    print([(b['key'],b['id'],b['bounds'],len(b['facades'])) for b in result])
if __name__=='__main__':main()
