import * as T from 'three';
import {type Kit} from './kit';
import {front} from './craft';
import {walk} from './ground';
import type {XY} from './kit';

// Lake edge and the corresponding top of the graded beach.
const strips=[
 [790.4,-65.4,781,-72],[798.6,-75.4,790,-87],[807.7,-86.6,798,-95],
 [810.2,-89.6,801,-98],[824,-105.5,813,-109],[827.9,-107.3,818,-113],
 [839.7,-119.8,830,-124],[849.1,-125.5,839,-133],[863.1,-140.8,851,-144],
 [872.3,-140.7,862,-155],[876,-143.4,870,-162],[890.6,-152.8,882,-168],
 [902.1,-152.6,896,-173],[917.5,-157.9,912,-174],
];

function gravel(k:Kit){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#978670';ctx.fillRect(0,0,256,256);
 const palette=['#ded1b6','#d0bda4','#b1a188','#f0e3c7','#bdb6a4','#ddcfbd'];
 for(let i=0;i<4900;i++){
  const x=k.random()*256,y=k.random()*256;
  ctx.beginPath();
  ctx.ellipse(x,y,1.53+2.1*k.random(),1.17+k.random(),k.random()*Math.PI,0,2*Math.PI);
  ctx.fillStyle=palette[Math.floor(k.random()*palette.length)];ctx.fill();
 }
 const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}

export function galets(k:Kit){
 const path:XY[]=[[705,-32],[770,-59],[811.5,-108.5],[823.5,-119.5],[842.5,-138.5],[881,-175]];
 walk(k,path,4.31,0xc9bda5,.256,'solid',.68,2.05);
 walk(k,path,3.86,0x908c82,.305,'asphalt',.68,2.05);
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[u,v]=path[j],len=Math.hypot(u-x,v-z);
  const dx=(u-x)/len,dz=(v-z)/len;
  const count=Math.round(len/1.43);
  for(let i=0;i<count;i++){
   const d=(i+.5)*len/count,a=x+dx*d+dz*2.123,b=z+dz*d-dx*2.123;
   k.at([a,k.height(a,b),b],Math.atan2(-dz,dx),()=>{
    k.box([0,.164,0],[len/count-.02,.352,.232],i%3?0xbcb39f:0xc7bda7);
   });
   if(i%15===6&&i<count-3)k.lamp(a+dz*.51,k.height(a,b)+.09,b-dx*.51,3.64);
  }
 }
 for(const [x,z] of [[800,-98],[819,-118],[844,-143],[859,-159]]){
  k.at([x-1.68,k.height(x-1.68,z-1.68),z-1.68],.78,()=>{
   k.box([0,-.193,0],[4.81,.939,1.594],0x947755);
   for(let j=0;j<12;j++){
    const a=(j%6)*.744-1.86,b=Math.floor(j/6)*.754-.36;
    k.post([a,.597,b],.438,.353,.522,j%3?0x74823e:0x617c43,8,'leaves');
    k.post([a,.93,b],.112,.113,.13,j%3?0xeebd61:0xc390ad,7,'leaves');
   }
  });
 }
 const vertices:number[]=[],uv:number[]=[],tints:number[]=[],indices:number[]=[];
 const rows=12;
 function section(a:number[],b:number[],t:number){
  const [x,z,u,v]=a.map((value,i)=>T.MathUtils.lerp(value,b[i],t));
  const start=vertices.length/3;
  for(let j=0;j<=rows;j++){
   const f=j/rows;
   const px=T.MathUtils.lerp(x,u,f),pz=T.MathUtils.lerp(z,v,f);
   const y=Math.max(k.height(px,pz)+.12,-.14+2.39*(1-(1-f)**2.25));
   vertices.push(px,y,pz);uv.push(px/3,pz/3);
   const tone=.357+.529*T.MathUtils.smoothstep(f,.06,.36)+.062*k.random();
   tints.push(tone,tone,tone);
   const n=start+j;
   if(j>0&&start)indices.push(n-rows-2,n-1,n,n,n-rows-1,n-rows-2);
  }
 }
 section(strips[0],strips[1],0);
 for(let i=1;i<strips.length;i++){
  const a=strips[i-1],b=strips[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]));
  for(let j=1;j<=n;j++)section(a,b,j/n);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:gravel(k),vertexColors:true,roughness:1,side:T.DoubleSide}));
 mesh.name='Jeunes-Rives gravel';mesh.receiveShadow=true;
 k.attach(mesh,[0,0,0]);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 function level(x:number,z:number){
  ray.ray.origin.set(x,8,z);
  return ray.intersectObject(mesh,false)[0]?.point.y??k.height(x,z)+.23;
 }
 for(const [x,z,a,b] of [[807.6,-89.5,820.6,-76],[825.1,-108.8,839.8,-93],[849.4,-127.7,863.8,-112.9],[871,-144.3,885.8,-128.6]]){
  front(k,[a,b],[x,z],L=>{
   const h=Math.max(.813,level(x,z)+.093),fall=(h-.813)/5;
   const steps=Math.ceil(L/.233);
   for(let i=0;i<steps;i++){
    const u=L*(i+.5)/steps;
    k.box([u,h-Math.min(5,u)*fall-.058,0],[L/steps-.009,.116,u>L-4?3.65:2.196],i%4?0xc4a47c:0xb3926f);
   }
   for(const s of [-1,1]){
    const steel=0x838e8f;
    k.bar([0,h-.172,s*.938],[5,.641,s*.938],.102,steel,6);
    k.box([(L+5)/2,.651,s*.938],[L-5,.166,.126],steel);
    for(let j=1;j<=5;j++){
     const u=5+(L-5.48)*(j-1)/4;
     k.post([u,.114,s*.938],.095,.095,1.184,steel,7);
     k.box([u,.63,0],[.133,.144,u>L-4?3.56:2.12],steel);
    }
    const v=.365*s;
    k.bar([L-.714,.8,v],[L-.714,1.492,v],.038,steel);
    k.bar([L-.714,1.492,v],[L+.193,1.492,v],.038,steel);
    k.bar([L+.193,1.492,v],[L+.193,-.59,v],.038,steel);
   }
   for(let j=0;j<4;j++)k.box([L+.193,.686-.253*j,0],[.117,.036,.744],0x989690);
  });
 }
 for(const [x,z] of [[836,-129],[817,-109],[799,-95]])k.bench(x,Math.max(level(x,z),k.height(x,z)+.3,2.35),z,.796);
 for(const [x,z] of [[838,-124],[805,-91],[878,-161]]){
  k.at([x,level(x,z)+.18,z],.756,()=>{
   k.post([0,-.445,0],1.156,1.083,.91,0xc4b7a1,16);
   k.post([0,1.122,0],.089,.084,2.244,0x888d8c);
   k.bar([0,2.192,0],[0,2.241,.471],.044,0xbabfbd);
   k.post([0,2.183,.472],.115,.038,.096,0x565e5d);
   k.bar([0,1.1,0],[0,1.1,.123],.048,0x56635c);
  });
 }
}
