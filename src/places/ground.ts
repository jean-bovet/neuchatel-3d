import * as T from 'three';
import type {Kit,XY} from './kit';
import {litGround} from '../cityLight';

// A shared, terrain-following sheet avoids seams at intersecting road markings.
export function roadSheet(k:Kit,canvas:HTMLCanvasElement,x:number,z:number,w:number,h:number){
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const geo=new T.PlaneGeometry(w,h,Math.ceil(w),Math.ceil(h));
 geo.rotateX(-Math.PI/2).translate(x,0,z);
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,k.height(p.getX(i),p.getZ(i))+.32);
 geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({map,roughness:.94,alphaTest:.5});
 litGround(material);
 const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;
 return mesh;
}

// Subdivide along and across each strip so that markings follow the local slope.
export function strip(k:Kit,[x,z]:XY,[u,v]:XY,width:number,color:number,lift=.23){
 const length=Math.hypot(u-x,v-z);
 if(length<.01)return;
 const geometry=new T.PlaneGeometry(length,width,Math.ceil(length/1.5),Math.ceil(width/1.5));
 geometry.rotateX(-Math.PI/2).rotateY(Math.atan2(z-v,u-x)).translate((x+u)/2,0,(z+v)/2);
 const p=geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,k.height(p.getX(i),p.getZ(i))+lift);
 geometry.computeVertexNormals();
 k.pavement.add(geometry,[0,0,0],color);
}
export function walk(k:Kit,path:XY[],width:number,c:number,h=.23,finish:'solid'|'asphalt'='solid',spacing=1.2,minLevel=-Infinity){
 // Share the cross section at each bend to avoid triangular holes between strips.
 const points=path.map(p=>new T.Vector2(...p));
 const normals=points.slice(1).map((p,i)=>{
  const d=p.clone().sub(points[i]).normalize();
  return new T.Vector2(-d.y,d.x);
 });
 const offsets=points.map((_,i)=>{
  const a=normals[i-1]??normals[0],b=normals[i]??a;
  const n=a.clone().add(b).normalize();
  return n.multiplyScalar(.5*width/Math.max(.5,n.dot(b)));
 });
 for(let i=1;i<points.length;i++){
  const steps=Math.ceil(points[i-1].distanceTo(points[i])/spacing);
  const geometry=new T.PlaneGeometry(1,1,steps,Math.ceil(width/spacing));
  const p=geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   const t=p.getX(j)+.5,offset=offsets[i-1].clone().lerp(offsets[i],t);
   const {x,y:z}=points[i-1].clone().lerp(points[i],t).addScaledVector(offset,-2*p.getY(j));
   p.setXYZ(j,x,Math.max(minLevel,k.height(x,z))+h,z);
  }
  geometry.computeVertexNormals();
  k.pavement.add(geometry,[0,0,0],c,finish);
 }
}
