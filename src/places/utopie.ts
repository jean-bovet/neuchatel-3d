import * as T from 'three';
import {type Kit,type XY,iron,cream} from './kit';
import {front} from './craft';
import type {Geography} from '../geography';

const steel=0x39444a,concrete=0xbdb9ac;
const edge:XY[]=[[-65,125],[-70,171],[-68,183],[-63,190],[-54,194],[-43,194],[104,186],[114,185]];
const beds:XY[][]=[
[[-39.3,178.5],[-39.4,179.3],[-40.0,179.3],[-40.9,179.8],[-41.2,180.9],[-40.9,182.0],[-40.0,182.5],[-39.0,182.5],[-38.9,183.0],[-14.8,181.3],[-14.9,180.5],[-14.0,180.4],[-13.3,179.7],[-13.1,178.9],[-14.1,177.4],[-15.3,177.4],[-15.3,176.7],[-39.3,178.5]],
[[-24.9,150.8],[-23.7,150.8],[-20.3,155.3],[-17.5,160.9],[-15.6,166.1],[-14.7,171.9],[-15.3,172.1],[-15.5,172.8],[-39.8,174.7],[-40.0,174.3],[-40.9,173.9],[-41.2,171.9],[-42.1,170.1],[-41.7,169.2],[-41.8,168.4],[-24.9,150.8]],
[[-50.3,163.8],[-47.7,164.7],[-47.1,164.2],[-46.0,164.4],[-29.1,146.8],[-29.1,145.6],[-34.2,142.1],[-40.1,139.4],[-46.7,137.7],[-47.0,138.3],[-47.8,138.5],[-50.9,162.7],[-50.3,163.8]],
[[-55.4,137.5],[-56.2,137.5],[-59.5,161.2],[-58.8,161.3],[-58.8,162.5],[-58.5,163.0],[-57.8,163.5],[-56.8,163.6],[-56.1,163.3],[-55.7,161.9],[-54.8,162.0],[-51.7,138.0],[-52.3,137.9],[-52.3,136.7],[-53.5,135.7],[-55.1,136.3],[-55.4,137.5]],
[[-52.9,167.8],[-50.2,168.3],[-47.6,169.9],[-46.6,170.9],[-45.3,173.6],[-45.0,177.0],[-46.3,180.2],[-48.5,182.4],[-51.2,183.6],[-54.3,183.8],[-57.4,182.7],[-59.7,180.6],[-61.0,177.5],[-61.0,174.2],[-59.9,171.4],[-57.6,169.0],[-54.5,167.8],[-52.9,167.8]],
[[-19.2,149.5],[-11.9,142.2],[-10.7,141.7],[-8.4,141.5],[-2.6,142.3],[-7.2,177.1],[-4.0,177.5],[-4.2,180.4],[-9.7,180.8],[-10.5,171.2],[-11.7,164.6],[-14.3,157.5],[-19.2,149.5]],
];

// Keep the shoreline mask and blend the back of the embankment into the paths.
export function gradeEsplanade(g:Geography){
 const t=g.coreTerrain!;
 for(let i=0;i<t.heights.length;i++){
  const x=t.minX+(i%t.columns)*t.width/(t.columns-1);
  const z=t.minZ+Math.floor(i/t.columns)*t.depth/(t.rows-1);
  if(x< -83||x>117||z<120||z>207||t.waterMask?.[i])continue;
  const inside=Math.min((x+74)/6,(116-x)/7,(z-166)/9,(198-.055*x-z)/5);
  if(inside>0)t.heights[i]=T.MathUtils.lerp(t.heights[i],433.97,Math.min(1,inside));
  for(let j=1;j<edge.length;j++){
   const [a,b]=edge[j-1],[c,d]=edge[j],L=Math.hypot(c-a,d-b);
   const along=((x-a)*(c-a)+(z-b)*(d-b))/L;
   const out=((z-b)*(c-a)-(x-a)*(d-b))/L;
   if(out>0&&out<12&&along>=-2&&along<=L+2)
    t.heights[i]=Math.min(t.heights[i],433.3-out*.71);
  }
 }
 for(const id of [40703845,1188051651,1188051652,35681667,39442824,56129664,334759487,1471939399])
  g.surfaceAreaIds?.add(id);
}

// Utopie: the cantilever projects beyond a short stone pier. Local +Z is lakeward.
export function utopie(k:Kit){
 k.at([112.2,0,186.4],Math.atan2(14.2,43.3),()=>{
  k.box([0,1.96,7.47],[2.96,5.27,17.18],0x827e72);
  for(const d of [-1,1]){
   k.box([d*1.09,4.83,7.58],[.79,.73,15.52],concrete);
   for(let i=0;i<16;i++)k.box([d*1.09,5.211,i+.32],[.81,.066,.957],cream);
  }
  for(let i=0;i<47;i++)k.box([0,4.628,i*.283],[1.43,.137,.274],0x8f8779);
  for(let i=0;i<7;i++)k.box([0,4.77+i*.17,13.37+i*.323],[1.405,.19,.33],concrete);
  const end=45.56,start=15.46,length=end-start;
  k.box([0,5.61,(start+end)/2],[2.98,.53,length],steel);
  k.box([0,2.02,21.71],[2.37,6.72,12.21],0x8d8677);
  for(let j=0;j<9;j++)k.box([0,.31+j*.559,21.78],[2.389,.035,12.22],0x675f56);
  k.box([0,5.151,21.55],[2.78,.445,13.31],concrete);
  for(let i=0;i<166;i++)k.box([0,5.912,start+(i+.5)*length/166],[2.82,.108,length/166-.011],k.random()>.5?0xb2997b:0xaa9075);
  for(const d of [-1,1]){
   for(const h of [5.98,7.14])k.box([d*1.443,h,(start+end)/2],[.084,.091,length+.12],steel);
   for(let i=0;i<=172;i++)k.post([d*1.443,6.56,start+i*length/172],.018,.018,1.18,iron,5);
   k.box([d*1.34,5.431,35.93],[.144,.24,19.26],steel);
   k.bar([d*1.39,5.58,16.2],[d*2.61,5.58,16.2],.099,steel);
   for(const u of [-.55,.55])k.bar([d*2.61,5.58,16.2],[d*2.84,4.76,16.2+u],.039,iron);
   k.add(new T.BoxGeometry(1.24,1.86,1.76).rotateZ(d*.29),[d*2.84,3.82,16.2],0x767566);
   for(const u of [-.57,.57])k.add(new T.BoxGeometry(1.32,1.91,.113).rotateZ(d*.29),[d*2.84,3.82,16.2+u],steel);
  }
  for(let i=0;i<=16;i++)k.post([(i-8)*.18,6.56,end],.018,.018,1.18,iron,6);
  k.box([0,7.14,end],[2.99,.095,.09],steel);
  for(let j=0;j<8;j++)k.box([0,6.192,39.77+.18*j],[.45,.476,.153],0x67513d);
 });
}

function lawn(k:Kit,points:XY[],height:number,colour:number){
 const shape=new T.ShapeGeometry(new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z))));
 shape.rotateX(-Math.PI/2);
 k.pavement.add(shape,[0,height,0],colour);
}
function bank(k:Kit,a:XY,b:XY){
 front(k,a,b,L=>{
  k.box([L/2,2.14,0],[L+.08,5.46,1.21],0x797971);
  k.box([L/2,5.03,0],[L+.13,.289,1.44],concrete);
  for(let i=0;i<L;i+=1.39)for(let j=0;j<6;j++){
   const stone=new T.DodecahedronGeometry(.8+k.random()*.53).scale(1,.72,1.23).rotateY(k.random()*3).rotateX(k.random()*.38);
   k.add(stone,[i+k.random()*.66,3.67-j*.712+k.random()*.37,j*1.38+1],k.random()>.5?0x867c6a:0x9c9484);
  }
 });
}
export function esplanade(k:Kit){
 lawn(k,[...edge,[108,175],[0,175],[1,131],[-18,135],[-51,123]],5.18,0xb8b2a6);
 for(let i=1;i<edge.length;i++)bank(k,edge[i],edge[i-1]);
 // Fill the wedges where successive stretches of riprap change direction.
 for(let i=1;i<edge.length-1;i++){
  const [x,z]=edge[i],[a,b]=edge[i-1],[c,d]=edge[i+1];
  const from=Math.atan2(z-b,x-a),to=Math.atan2(d-z,c-x);
  for(let n=1;n<=8;n++){
   const count=Math.ceil(Math.abs(to-from)*n)+1;
   for(let j=0;j<=count;j++){
    const t=from+(to-from)*j/count;
    k.add(new T.DodecahedronGeometry(1.09).rotateY(t+j),[x-n*Math.sin(t),4.13-n*.486,z+n*Math.cos(t)],j%2?0x998e7b:0x867c6a);
   }
  }
 }
 for(const poly of beds){
  lawn(k,poly,5.243,0x6b894a);
  for(let i=1;i<poly.length;i++){
   const [x,z]=poly[i-1],[u,v]=poly[i];
   k.bar([x,5.26,z],[u,5.26,v],.106,cream,6);
  }
 }
 // Flowerbeds at the centroids visible in the aerial image.
 for(const [x,z,r] of [[-52.8,175.7,1.9],[-46.4,153.1,2.34],[-34.6,146.2,2.26],[-34.2,165.5,2.41],[-27.4,170.7,2.07],[-22.8,157.1,2.39]]){
  k.post([x,5.28,z],r,r,.131,0x894f3a,24);
  for(let j=1;j<=62;j++){
   const a=j*2.4,d=r*.94*Math.sqrt(j/62);
   k.add(new T.IcosahedronGeometry(.295).scale(1,.83,1),[x+Math.sin(a)*d,5.392,z+Math.cos(a)*d],j%3?0xd95743:0xefac60,'leaves');
  }
 }
 for(let i=0;i<5;i++)k.box([-53+i*.191,7.86,175.7],[.152,5.12+Math.sin(i)*.75,.34],iron);
 for(let i=0;i<12;i++){
  const x=1+i*8.26,z=181-i*.437;
  k.bench(x,5.2,z,.054);
  if(i%2===0)k.lamp(x+2.73,5.18,z-1.26,4.04);
 }
 for(let i=0;i<9;i++)k.trees.push([4+i*10.3,179.6-i*.57,(i<5?2.35:3.18)+k.random()*.73]);
 for(const [x,z] of [[-63,180],[-50,185],[-25,184],[-13,183],[-14,158],[-52,133]])k.lamp(x,5.18,z,3.76);
}
