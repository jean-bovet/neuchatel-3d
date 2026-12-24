import * as T from 'three';
import {type Kit,type XY,iron} from './shared/kit';

// The garden is outside the fine tiles. Interpolate the actual PlaneGeometry
// triangles across the hillside, including the NE–SW diagonal in each cell.
function slope(k:Kit,x:number,z:number){
 const t=k.g.terrain,d=t.width/(t.columns-1);
 const i=Math.floor((x-t.minX)/d),j=Math.floor((z-t.minZ)/d);
 const a=t.minX+i*d,b=t.minZ+j*d,u=(x-a)/d,v=(z-b)/d;
 return u+v<=1?k.height(a,b)*(1-u-v)+k.height(a+d,b)*u+k.height(a,b+d)*v:
  k.height(a+d,b+d)*(u+v-1)+k.height(a,b+d)*(1-u)+k.height(a+d,b)*(1-v);
}

const foliage=new T.IcosahedronGeometry(1);
export function shrub(k:Kit,x:number,z:number,r:number,h:number,color:number){
 k.add(foliage,[x,slope(k,x,z)+h*.35,z],color,'leaves',[r,h*.65,r*.92]);
}

// The mapped perimeter walk and the service lane are already in geography.
// Only fill the interior of the Jardin de l'évolution here.
export function evolution(k:Kit){
 const gravel=0xc3af8b,soil=0x725d43,limestone=0xcab997;
 const X=432.7,Z=-1009.2;
 const polar=(r:number,a:number):XY=>[X+r*Math.sin(a),Z-r*Math.cos(a)];
 function strip(n:number,edges:(t:number)=>[XY,XY],color:number,lift:number){
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=n;i++){
   for(const [x,z] of edges(i/n))vertices.push(x,slope(k,x,z)+lift,z);
   const j=i*2;
   if(i)indices.push(j-2,j,j-1,j-1,j,j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
  g.computeVertexNormals();
  k.add(g,[0,0,0],color);
 }
 function arc(r:number,w:number,start:number,end:number,color:number,lift:number){
  strip(Math.ceil((end-start)*r*1.4),t=>{
   const a=start+(end-start)*t;
   return [polar(r-w/2,a),polar(r+w/2,a)];
  },color,lift);
 }
 const pi=Math.PI;
 arc(2.35,2.2,0,2*pi,gravel,.075);
 arc(10.8,1.4,-1.86,1.86,gravel,.075);
 arc(16.6,1.65,-1.86,1.86,gravel,.075);
 for(const a of [-1.86,-.94,0,.94,1.86]){
  const reach=a===0?21.6:a===.94?24.8:17.4;
  strip(22,t=>{
   const [x,z]=polar(3.35+(reach-3.35)*t,a),dx=.64*Math.cos(a),dz=.64*Math.sin(a);
   return [[x+dx,z+dz],[x-dx,z-dz]];
  },gravel,.09);
 }
 for(const [r,w] of [[7,2.65],[13.7,2.45]]){
  for(let i=-2;i<2;i++){
   const start=i*.93+1.32/r,end=(i+1)*.93-1.32/r;
   arc(r,w,start,end,soil,.065);
   for(let j=0;j<Math.floor((end-start)*r*2.4);j++){
    const [x,z]=polar(r+(k.random()-.5)*1.8,start+(end-start)*k.random());
    const h=.35+k.random()*.86;
    shrub(k,x,z,.38+k.random()*.55,h,[0x597436,0x859345,0x42603d,0x749260][(j+i+2)%4]);
    if(j%3===0)k.add(foliage,[x,slope(k,x,z)+h*.91,z],i%2?0xe1c262:0xaa7791,'solid',[.23,.17,.24]);
   }
   const [x,z]=polar(r+1.48,(start+end)/2),y=slope(k,x,z);
   k.at([x,y,z],-(start+end)/2,()=>{
    k.post([0,.29,0],.025,.025,.6,iron,5);
    k.add(new T.BoxGeometry(.39,.035,.24).rotateX(.47),[0,.59,0],0xeee8ce);
   });
  }
 }
 const y=slope(k,X,Z);
 k.post([X,y+.05,Z],1.56,1.56,.65,limestone,32);
 k.post([X,y+.39,Z],1.29,1.29,.04,0x477573,32);
 k.post([X,y+.66,Z],.41,.24,.54,limestone);
 k.post([X,y+.98,Z],.29,.69,.21,limestone,20);
 k.post([X,y+1.1,Z],.56,.56,.04,0x477573,20);
 // Mixed border between the lane and the upper walk.
 for(let i=0;i<55;i++){
  const x=417+k.random()*31,z=-1033.8+k.random()*1.9;
  shrub(k,x,z,.56+k.random()*.61,.55+k.random()*1.6,i%3?0x546b35:0x85944b);
 }
}
