import * as T from 'three';
import {Kit,iron} from '../places/shared/kit';
import type {Geography} from '../data/geography';

// Longitudinal stations. The stern is flat, with a narrower waterline and
// an upswept bow. Build matching lofts for the topsides and boot stripe.
const stations=[[-3.47,.71,.73],[-2.86,.99,.72],[-1.4,1.13,.703],
 [0,1.17,.715],[1.4,.94,.75],[2.58,.54,.84],[3.22,.23,.91],[3.67,.006,.97]];
function shell(lower:number,upper:number,bottom:number,top:number){
 const v:number[]=[];
 for(const [x,w,h] of stations){
  v.push(x,h*lower,-w*bottom,x,h*upper,-w*top,x,h*upper,w*top,x,h*lower,w*bottom);
 }
 const indices:number[]=[];
 for(let i=0;i<stations.length-1;i++){
  for(let j=0;j<4;j++){
   const a=4*i+j,b=4*i+(j+1)%4;
   indices.push(a,b,b+4,a,b+4,a+4);
  }
 }
 const end=4*(stations.length-1);
 indices.push(0,3,2,0,2,1,end,end+1,end+2,end,end+2,end+3);
 const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(v,3));
 geometry.setIndex(indices);
 const flat=geometry.toNonIndexed();flat.computeVertexNormals();
 return flat;
}

function sail(fore:boolean){
 const rows=12,cols=10,v:number[]=[],indices:number[]=[];
 for(let j=0;j<=rows;j++){
  const t=j/rows;
  for(let i=0;i<=cols;i++){
   const u=i/cols;
   const gap=fore?.52+2.82*(1-t):.28;
   const span=(fore?-2.59:-3.16)*(1-t)+.04*Math.sin(Math.PI*t);
   const y=fore?1.03+6.78*t+.41*u*(1-t):1.91+6.97*t+.09*u*(1-t);
   v.push(gap+u*span,y,(1-t)*(.33*Math.sin(Math.PI*u)+.39*u));
   if(i&&j){
    const p=j*(cols+1)+i;
    indices.push(p-cols-2,p-cols-1,p-1,p-1,p-cols-1,p);
   }
  }
 }
 const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

function yacht(g:Geography,night:{value:number},detail:boolean){
 const k=new Kit(g),white=0xf8f3de,blue=0x24465e,rail=0x9c9e95,wood=0x99542d;
 k.add(shell(-.41,.235,.63,.88),[0,0,0],blue);
 k.add(shell(.235,.826,.88,.985),[0,0,0],white);
 k.add(shell(.826,.93,.985,1),[0,0,0],blue);
 k.add(shell(.93,1,1,1),[0,0,0],white);
 k.post([.37,4.84,0],.067,.036,8.37,rail,8);
 for(const fore of [true,false]){
  const cloth=sail(fore);
  k.add(cloth,[0,0,0],fore?0xf2e8cd:0xfff9ed);
  if(!detail)continue;
  const p=cloth.attributes.position;
  for(let j=2;j<12;j+=2)for(let i=0;i<10;i++){
   const a=11*j+i;
   k.bar([p.getX(a),p.getY(a),p.getZ(a)],[p.getX(a+1),p.getY(a+1),p.getZ(a+1)],.009,0xd1c4a9,4);
  }
 }
 k.box([-.16,.846,0],[2.91,.339,1.6],white);
 k.box([-.19,1.064,0],[2.65,.19,1.42],blue);
 k.box([-.23,1.189,0],[2.77,.08,1.49],white);
 if(detail){
  k.box([-2.52,.755,0],[1.71,.076,1.25],wood);
  // Seated helmsman, facing forward with a hand on the tiller.
  const oval=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number)=>{
   k.add(new T.SphereGeometry(1,10,7).scale(w,h,d),[x,y,z],tint);
  };
  k.bar([-3.35,1.01,0],[-2.16,1.28,-.24],.032,wood);
  oval(-2.42,1.24,-.56,.18,.39,.205,0xc46124);
  oval(-2.39,1.72,-.56,.127,.164,.118,0xbd845e);
  oval(-2.37,1.815,-.56,.179,.071,.141,blue);
  for(const s of [-1,1]){
   k.bar([-2.45,1.435,-.56+s*.149],[-2.19,1.24,-.55+s*.26],.063,blue);
   oval(-2.155,1.258,-.55+s*.26,.071,.059,.061,0xbd845e);
   k.bar([-2.42,1.007,-.53+s*.083],[-2.02,1.052,-.41+s*.083],.093,iron);
   k.bar([-2.02,1.052,-.41+s*.083],[-1.99,.78,-.41+s*.083],.064,iron);
  }
  k.bar([.37,1.89,0],[-2.89,1.978,.39],.042,rail);
  k.bar([.36,8.96,0],[-3.37,1,0],.011,iron);
  k.bar([.36,8.98,0],[3.47,1,0],.011,iron);
  k.bar([.36,5.96,-.69],[.36,5.96,.69],.023,rail);
  for(const s of [-1,1]){
   k.bar([.36,8.95,0],[.36,5.96,.69*s],.009,iron);
   k.bar([.36,5.96,.69*s],[-.19,.74,1.07*s],.01,iron);
   k.box([-2.37,.86,.66*s],[1.35,.178,.229],white);
   for(const x of [-1.32,-.67,.06,.74,1.06])k.box([x,1.066,.707*s],[.087,.23,.063],white);
   for(let i=0;i<stations.length;i++){
    const [x,w,h]=stations[i];
    k.bar([x,h,w*s],[x,h+.43,w*s],.018,rail);
    if(!i)continue;
    const [px,pw,ph]=stations[i-1];
    k.bar([px,ph+.43,pw*s],[x,h+.43,w*s],.012,rail);
    k.bar([px,ph,pw*s],[x,h,w*s],.034,wood);
   }
  }
  k.bar([-3.27,.71,0],[-3.68,2.14,0],.023,wood);
  k.box([-3.84,1.877,0],[.476,.476,.018],0xbe2826);
  k.box([-3.84,1.877,0],[.29,.091,.024],white);
  k.box([-3.84,1.877,0],[.091,.29,.028],white);
  k.box([.37,9.05,0],[.091,.13,.093],0xfff1c9,'lamp');
 }
 const boat=k.build('Yacht',night);
 boat.traverse(o=>o.castShadow=false);
 return boat;
}

// A narrow, fading patch at the water plane stays level as the hull heels.
function foam(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const c=canvas.getContext('2d')!;
 let seed=274;
 const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<3900;i++){
  const u=rand(),s=i%2?1:-1;
  const width=(1-u)*95+16;
  const y=128+s*(width+(rand()-.5)*width*.65+Math.sin(u*42)*3);
  c.fillStyle='rgba(233,248,245,'+(.72*u)+')';
  c.fillRect(512*u,y,1+rand()*12,rand()*2.9);
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(11,6.4).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));
 mesh.position.set(-2.73,.068,0);
 return mesh;
}

export function sailing(group:T.Group,g:Geography,locations:{x:number;z:number;phase:number}[]){
 const night={value:0};
 const model=yacht(g,night,true),wake=foam();
 const far=yacht(g,night,false).children[0] as T.Mesh;
 const fleet=new T.InstancedMesh(far.geometry,far.material,locations.length);
 fleet.name='Distant sails';fleet.frustumCulled=false;group.add(fleet);
 const boats=locations.map(location=>{
  const root=new T.Group(),boat=model.clone();
  root.name='Lake sailboat';root.add(boat,wake.clone());group.add(root);
  return {...location,root,boat};
 });
 const transform=new T.Matrix4();
 let previousTime=NaN;
 return (time:number,dark:number,eye:T.Vector3)=>{
  night.value=dark;
  const changed=time!==previousTime;
  previousTime=time;
  let rebuild=changed;
  let index=0;
  for(const {x,z,phase,root,boat} of boats){
   if(changed){
    const a=phase+.032+(time-4)*.04;
    root.position.set(x+35*Math.sin(a),0,z+35*Math.cos(a));
    root.rotation.y=a;
    boat.position.y=.05+.039*Math.sin(time*1.25+phase);
    boat.rotation.x=.094+.029*Math.sin(time*.94+phase);
    boat.rotation.z=.019*Math.sin(time*1.31+phase);
   }
   const near=root.position.distanceToSquared(eye)<215**2;
   // A change in membership shifts all following instance slots.
   if(near!==root.visible)rebuild=true;
   root.visible=near;
   if(!near){
    if(!rebuild){index++;continue;}
    root.updateMatrix();boat.updateMatrix();
    fleet.setMatrixAt(index++,transform.multiplyMatrices(root.matrix,boat.matrix));
   }
  }
  fleet.count=index;
  if(index&&rebuild)fleet.instanceMatrix.needsUpdate=true;
 };
}
