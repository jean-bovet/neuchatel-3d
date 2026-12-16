import * as T from 'three';
import {Kit,iron,type XY,type P} from './kit';

const alignment:XY[]=[[-341.9,57.5],[-331.9,54.2],[-310.2,48],[-298.2,45.8],[-286.3,43.7],[-270.9,41.5],[-254.9,39.7],[-229.7,38.2],[-209.4,38.8],[-196.8,40.4],[-183.3,42.9],[-170,46.4],[-156,51.3],[-144.9,55.8],[-141.9,57.2]];
export const railLine=new T.CatmullRomCurve3(alignment.map(([x,z])=>new T.Vector3(x,5.22,z)));
railLine.arcLengthDivisions=420;
export function littorail(k:Kit){
 const length=railLine.getLength();
 // The rail top is the common reference for track hardware and rolling stock.
 function point(d:number,v:number,h:number):P{
  const u=T.MathUtils.clamp(d/length,0,1);
  const p=railLine.getPointAt(u),t=railLine.getTangentAt(u);
  return [p.x-v*t.z,p.y+h,p.z+v*t.x];
 }
 function strip(z0:number,y0:number,z1:number,y1:number,tint:number,gravel=false){
  const v:number[]=[],index:number[]=[];
  for(let j=0;j<=140;j++){
   const d=length*j/140,a=j*2;
   v.push(...point(d,z0,y0),...point(d,z1,y1));
   if(j)index.push(a-2,a-1,a,a,a-1,a+1);
  }
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setIndex(index);geo.computeVertexNormals();
  k.add(geo,[0,0,0],tint,gravel?'asphalt':'solid');
 }
 strip(-2.33,-.66,-1.29,-.225,0x736b62,true);
 strip(-1.29,-.225,1.29,-.225,0x655f59,true);
 strip(1.29,-.225,2.33,-.66,0x736b62,true);
 const gravel=new T.IcosahedronGeometry(1,0);
 for(const z of [-.534,.534]){
  strip(z-.074,-.177,z+.074,-.177,0x624b39);
  strip(z-.029,-.177,z-.029,-.01,0x684937);
  strip(z+.029,-.01,z+.029,-.177,0x604433);
  strip(z-.034,0,z+.034,0,0xc1c1b9);
 }
 const count=Math.round(length/.69);
 for(let i=0;i<count;i++){
  const d=(i+.5)*length/count,t=railLine.getTangentAt(d/length);
  k.at(point(d,0,-.233),Math.atan2(-t.z,t.x),()=>{
   k.box([0,0,0],[.23,.116,1.91],i%3?0x55473b:0x695643);
   for(let j=0;j<9;j++){
    const r=.026+.033*k.random();
    k.add(gravel,[.18+.28*k.random(),.014,k.random()*2.44-1.22],
     [0x736962,0x494744,0x8f8474][j%3],'solid',[r,.57*r,r*.82]);
   }
   for(const side of [-1,1])k.box([0,.064,.534*side],[.181,.025,.272],0x423d38);
  });
 }
 // Shorter spans on the curve keep the wire close to the track centre.
 const spans=Math.ceil(length/19);
 for(let i=0;i<=spans;i++){
  const d=length*i/spans,prev=length*(i-1)/spans;
  const offset=(i%2?1:-1)*.12;
  k.post(point(d,-1.98,2.74),.094,.067,6.8,iron,8);
  k.post(point(d,-1.98,-.17),.173,.156,.86,0x84837e,8);
  k.bar(point(d,-1.98,5.86),point(d,.56,5.86),.036,iron);
  k.bar(point(d,-1.98,4.65),point(d,-.52,5.86),.033,iron);
  k.bar(point(d,-1.98,5.18),point(d,offset,5.36),.026,iron);
  k.post(point(d,offset,5.62),.023,.023,.52,iron,5);
  for(const z of [-1.58,-1.45])k.bar(point(d,z,5.86),point(d,z+.077,5.86),.079,0x755040);
  if(i===0)continue;
  k.bar(point(prev,-offset,5.36),point(d,offset,5.36),.016,0x3c413e,5);
  for(let j=0;j<4;j++){
   const anchor=(n:number)=>point(prev+(d-prev)*n/4,offset*(n/2-1),5.86-.21*Math.sin(n*Math.PI/4));
   k.bar(anchor(j),anchor(j+1),.012,iron,5);
   if(j===2)k.bar(anchor(j),point((prev+d)*.5,0,5.36),.009,iron,5);
  }
 }
}
