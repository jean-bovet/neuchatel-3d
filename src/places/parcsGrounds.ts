import {BufferGeometry,Float32BufferAttribute} from 'three';
import {type Kit,type XY,type P,iron,stone} from './shared/kit';

// Interpolate both edges independently across the hillside.
function path(k:Kit,points:XY[],width:number){
 const vertices:number[]=[];
 let previous:P[]=[];
 // Adjacent segments share a single mitred edge at each bend.
 const normals=points.slice(1).map(([x,z],i)=>{
  const dx=x-points[i][0],dz=z-points[i][1],length=Math.hypot(dx,dz);
  return [dz/length,-dx/length];
 });
 const offsets=points.map((_,i)=>{
  const a=normals[i-1]??normals[i],b=normals[i]??a;
  const scale=width/(2*Math.max(.5,1+a[0]*b[0]+a[1]*b[1]));
  return [(a[0]+b[0])*scale,(a[1]+b[1])*scale];
 });
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z;
  const length=Math.hypot(dx,dz),n=Math.ceil(length);
  const [ax,az]=offsets[i-1],[bx,bz]=offsets[i];
  for(let j=i===1?0:1;j<=n;j++){
   const t=j/n;
   const edge=[-1,1].map(s=>{
    const u=x+dx*t+s*(ax+(bx-ax)*t),v=z+dz*t+s*(az+(bz-az)*t);
    return [u,k.height(u,v)+.12,v] as P;
   });
   if(previous.length)vertices.push(...previous[0],...edge[0],...previous[1],...edge[0],...edge[1],...previous[1]);
   previous=edge;
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.computeVertexNormals();
 k.pavement.add(g,[0,0,0],0xcabca4);
}

// Gravel terraces stop short of the retaining wall. Use narrow strips
// across the grade so the paving follows the two-metre elevation grid.
function terrace(k:Kit,[x,z]:XY,length:number,depth:number){
 const vertices:number[]=[];
 function point(i:number,j:number):P{
  const u=x+.885*i+.466*j,v=z-.466*i+.885*j;
  return [u,k.height(u,v)+.065,v];
 }
 const indices:number[]=[],stride=depth/2+1;
 for(let i=0;i<=length;i+=2)for(let j=0;j<=depth;j+=2){
  const a=vertices.length/3,b=a+stride;
  vertices.push(...point(i,j));
  if(i<length&&j<depth)indices.push(a,a+1,b,b,a+1,b+1);
 }
 const g=new BufferGeometry();
 g.setIndex(indices);
 g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.computeVertexNormals();
 k.pavement.add(g,[0,0,0],0xb29f80);
}

function stair(k:Kit,[x,z]:XY,[u,v]:XY){
 const dx=u-x,dz=v-z,length=Math.hypot(dx,dz),n=Math.ceil(length/.42);
 // A centre sample cuts the uphill half of each step into the bank.
 const height=(t:number)=>{
  const edge=(s:number)=>k.height(x+t*dx+s*dz/length,z+t*dz-s*dx/length);
  return Math.max(edge(-1.2),edge(0),edge(1.2));
 };
 k.at([x,0,z],Math.atan2(-dx,-dz),()=>{
  for(let i=0;i<n;i++){
   const y=height((i+1)/n),d=-length*(i+.5)/n;
   k.box([0,y-1.5,d],[2.4,3.3,length/n+.015],0xb9b6ac);
  }
  for(const s of [-1.08,1.08]){
   let last:P|undefined;
   for(let i=0;i<=10;i++){
    const p:P=[s,height(i/10)+1.17,-length*i/10];
    k.post([s,p[1]-.56,p[2]],.043,.043,1.12,iron,6);
    if(last)k.bar(last,p,.054,iron);
    last=p;
   }
  }
 });
}

function planting(k:Kit,trees:XY[]){
 for(const [x,z] of trees){
  const y=k.height(x,z);
  k.trees.push([x,z,1.7+k.random()*.7]);
  k.post([x,y-.15,z],1.66,1.66,.72,stone,12);
  k.post([x,y+.21,z],1.48,1.48,.09,0x77914c,12);
 }
}

export function schoolGrounds(k:Kit){
 terrace(k,[-458,-344],62,18);
 terrace(k,[-471,-374],30,10);
 stair(k,[-379.12,-344],[-390.28,-365.93]);
 stair(k,[-470.24,-354.25],[-476.95,-365.09]);
 stair(k,[-456.19,-386.06],[-464.83,-401.98]);
 path(k,[[-390.28,-365.93],[-405,-358],[-415,-358],[-417.3,-365]],3);
 path(k,[[-461.55,-339.75],[-452,-341],[-415,-358]],2.6);
 path(k,[[-456.19,-386.06],[-451,-378],[-457,-370]],2.5);
 path(k,[[-451,-378],[-434.56,-385.2],[-428,-386]],2.5);
 for(const [x,z] of [[-457.36,-369.76],[-427.67,-385.22]]){
  const y=k.height(x,z);
  k.at([x,y,z],Math.PI+.484,()=>{
   for(const s of [-1,1])for(const h of [5.2,9.1]){
    k.box([s*.82,h,.2],[1.25,2.35,.28],0x34434b);
    k.box([s*.82,h,.36],[.09,2.35,.07],stone);
    k.box([s*.82,h-1.18,.33],[1.45,.12,.24],stone);
   }
   k.box([0,1.4,.15],[2.56,3.24,.36],0x744326);
   k.box([0,3.15,.66],[3.5,.22,1.58],stone);
   for(const s of [-.6,.6])k.box([s,1.77,.35],[1,1.48,.08],0x354451);
  });
 }
 // Supports below the measured shelter roof.
 for(let i=0;i<=5;i++)for(const s of [0,1]){
  const x=-415+i*3.58+s*1.47,z=-348.2-i*1.36+s*3.9,y=k.height(x,z);
  k.post([x,(71.23+y)/2,z],.13,.13,71.23-y,stone);
 }
 planting(k,[[-448,-337],[-441,-334],[-432,-338],[-403,-364],[-451,-384],[-443,-386],[-437,-389]]);
 for(const [x,z] of [[-442,-337],[-436,-340],[-447,-383]])k.bench(x,k.height(x,z),z,.48);
}

export function templeApproach(k:Kit){
 for(let i=0;i<14;i++){
  const x=-1219.4+i*1.94,z=-91.5-i*.79,y=k.height(x,z);
  k.at([x,y,z],.387,()=>{
   k.box([0,.18,0],[2.1,1.2,.56],0x948879);
   k.box([0,.82,0],[2.11,.13,.68],0xbfb39c);
  });
 }
 path(k,[[-1229,-85.82],[-1224.68,-88.07],[-1203.07,-95.79],[-1185.43,-103.54]],1.8);
 path(k,[[-1224.68,-88.07],[-1223,-99],[-1217.1,-104]],3.6);
 planting(k,[[-1211,-96],[-1197,-103]]);
 k.bench(-1206,k.height(-1206,-97),-97,.39);
}
