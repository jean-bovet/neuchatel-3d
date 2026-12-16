import * as T from 'three';
import {type Geography} from '../geography';
import {Kit,type XY,stone,cream,iron,oak,glass} from './kit';
import {front,sash} from './craft';
import {mappedSheet} from './streets';

// These two enclosed parcels are on the 20 m city grid, beyond the centre
// and local insets. Follow the actual triangle, including on steep edges.
function ground(g:Geography,x:number,z:number){
 const t=g.terrain;
 const u=(x-t.minX)/20,v=(z-t.minZ)/20,i=Math.floor(u),j=Math.floor(v);
 const a=u-i,b=v-j,k=i+t.columns*j,h=t.heights;
 const shared=h[k+1]*a+h[k+t.columns]*b;
 return (a+b<=1?shared+(1-a-b)*h[k]:h[k+1]*(1-b)+h[k+t.columns]*(1-a)+(a+b-1)*h[k+t.columns+1])-429;
}

export function vineyards(g:Geography,parcels:number[][][],night:{value:number}){
 const result=new T.Group();
 for(const polygon of parcels){
  // Identify by mapped coordinates, independently of export order.
  const evole=polygon.some(([x,z])=>Math.hypot(x+1139.22,z-400.71)<.1);
  const west=polygon.some(([x,z])=>Math.hypot(x+2493.2,z-1081.58)<.1);
  if(!evole&&!west)continue;
  const k=new Kit(g);
  const [a,b,c,d]=polygon;
  const mix=(p:number[],q:number[],f:number):XY=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
  const rows=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
  const length=Math.hypot(d[0]-a[0],d[1]-a[1]);
  const count=Math.floor((length-2)/1.08);
  const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.91}),rows*count);
  leaves.name='Vine foliage';leaves.castShadow=true;
  const obj=new T.Object3D(),color=new T.Color();
  for(let r=0;r<rows;r++){
   const f=(r+.5)/rows,p=mix(a,b,f),q=mix(d,c,f);
   const yaw=Math.atan2(p[1]-q[1],q[0]-p[0]);
   for(let i=0;i<count;i++){
    const [x,z]=mix(p,q,(1+(i+.5)*(length-2)/count)/length);
    const y=ground(g,x,z);
    obj.position.set(x,y+1.13+.12*k.random(),z);
    obj.rotation.set(.16*k.random(),yaw,.54*(k.random()-.5));
    obj.scale.set(.74,.5+k.random()*.29,.29+k.random()*.14);
    k.post([x,y+.37,z],.047,.032,.96,0x704827,5);
    obj.updateMatrix();
    leaves.setMatrixAt(r*count+i,obj.matrix);
    leaves.setColorAt(r*count+i,color.setHSL(.194+k.random()*.065,.5+k.random()*.21,.158+k.random()*.109));
   }
   const spans=Math.ceil(length/4);
   for(let i=0;i<=spans;i++){
    const [x,z]=mix(p,q,(1+i*(length-2)/spans)/length),y=ground(g,x,z);
    k.post([x,y+.8,z],.057,.045,1.93,0x78563c,6);
    if(i===0)continue;
    const [u,v]=mix(p,q,(1+(i-1)*(length-2)/spans)/length),w=ground(g,u,v);
    for(const h of [.61,1.33])k.bar([x,y+h,z],[u,w+h,v],.016,iron,4);
   }
  }
  result.add(leaves,k.build('Vine stakes and wires',night));
 }
 return result;
}

function beds(ctx:CanvasRenderingContext2D,polygon:number[][]){
 const [a,b,c,d]=polygon;
 ctx.beginPath();
 for(const [x,z] of polygon)ctx.lineTo(x,z);
 ctx.fillStyle='#7b874e';ctx.fill();
 ctx.lineWidth=.52;ctx.strokeStyle='#b5a077';ctx.stroke();
 const rows=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
 for(let i=0;i<rows;i++){
  const t=(i+.5)/rows;
  ctx.beginPath();
  ctx.moveTo(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
  ctx.lineTo(d[0]+(c[0]-d[0])*t,d[1]+(c[1]-d[1])*t);
  ctx.lineWidth=.85;ctx.strokeStyle='#816d4f';ctx.stroke();
 }
}

export function vineyardPaths(g:Geography,parcels:number[][][]){
 const canvas=document.createElement('canvas');canvas.width=1040;canvas.height=960;
 const ctx=canvas.getContext('2d')!;
 ctx.setTransform(8,0,0,8,1170*8,-350*8);
 const west=document.createElement('canvas');west.width=1280;west.height=560;
 const verge=west.getContext('2d')!;
 verge.setTransform(4,0,0,4,2630*4,-990*4);
 for(const polygon of parcels){
  if(polygon.some(([x,z])=>Math.hypot(x+1139.22,z-400.71)<.1))beds(ctx,polygon);
  if(polygon.some(([x,z])=>Math.hypot(x+2493.2,z-1081.58)<.1))beds(verge,polygon);
 }
 ctx.beginPath();
 for(const [x,z] of [[-1110,400],[-1092,390],[-1081,409],[-1100,417]])ctx.lineTo(x,z);
 ctx.fillStyle='#74894e';ctx.fill();
 ctx.beginPath();ctx.moveTo(-1096,400);ctx.lineTo(-1089,414);
 ctx.lineWidth=2.25;ctx.strokeStyle='#c4b69b';ctx.stroke();
 ctx.lineJoin='round';
 for(const road of g.roads){
  if(road.id===156799908){
   verge.beginPath();
   for(const [x,z] of road.points)verge.lineTo(x,z);
   verge.lineWidth=10.4;verge.strokeStyle='#b6afa2';verge.stroke();
   verge.lineWidth=7.2;verge.strokeStyle='#66696a';verge.stroke();
  }
  if(![1125452026,1125452027,1541266531].includes(road.id??0))continue;
  g.surfaceAreaIds?.add(road.id!);
  ctx.beginPath();
  for(const [x,z] of road.points)ctx.lineTo(x,z);
  ctx.setLineDash([]);ctx.strokeStyle='#b9ad95';ctx.lineWidth=2;ctx.stroke();
  if(road.kind==='steps'){
   ctx.strokeStyle='#716757';ctx.lineWidth=1.48;ctx.setLineDash([.16,.37]);ctx.stroke();
  }
 }
 return [mappedSheet(g,canvas,'Évole vineyard stairs',-1170,350,140,120,20,-1170,350,130,120),
  mappedSheet(g,west,'Serrières vineyard',-2630,990,320,140,20)];
}

// Lake side of surveyed 49376C with a raised central bay.
export function coteau(k:Kit){
 for(const [a,b,c,d,raised] of [[-1099.1,399.6,-1103.2,402,0],[-1089.9,394.7,-1093.7,396.9,0],[-1094.6,398.4,-1097.7,400.2,1]]){
  front(k,[a,b],[c,d],L=>{
   const x=L/2,top=raised?43.72:41.15;
   k.box([x,(top+27)/2,.04],[L,top-27,.16],raised?0xe4c8a6:0xe9d6b4);
   for(const h of [30.14,33.54,40.88])k.box([x,h,.16],[L+.05,.21,.36],cream);
   for(let j=0;j<(raised?4:3);j++){
    const y=31.82+j*3.55;
    if(!j&&raised){
     k.arch(x,29.9,.28,1.69,3.31,false,oak);
     for(const side of [-1,1]){
      k.box([x+.39*side,31.69,.34],[.61,1.12,.09],glass,'pane');
      k.box([x+.39*side,30.65,.34],[.61,.74,.09],0x543526);
     }
     for(let i=0;i<5;i++)k.box([x,29.82-i*.155,.71+i*.395],[2.27,.2,.46],stone);
    }else{
     sash(k,x,y,.15,1.49,2.04,0x814438);
     k.box([x,y+1.19,.31],[1.97,.155,.29],stone);
     k.box([x,y+1.17,.41],[.27,.38,.19],cream);
    }
   }
   if(raised){
    k.box([x,33.86,.77],[3.12,.17,1.47],cream);
    for(let i=-8;i<=8;i++)k.box([x+i*.18,34.42,1.44],[.032,.98,.036],iron);
    k.box([x,34.91,1.44],[3,.062,.066],iron);
    for(const side of [-1,1]){
     k.box([x+1.44*side,34.91,.81],[.052,.061,1.32],iron);
     k.bar([x+side,33.21,.22],[x+side,33.81,1.28],.091,stone);
    }
   }
  });
 }
 for(const [x,z,r] of [[-1101,409,2.38],[-1089,400,2.19],[-1086,396,1.88],[-1124,381,3.29],[-1136,390,2.6],[-1115,389,2.49]])k.trees.push([x,z,r]);
 for(const [x,z] of [[-1104,412],[-1114,396],[-1122,381]])k.lamp(x,ground(k.g,x,z),z,3.5);
}
