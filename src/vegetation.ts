import * as THREE from 'three';
import {sampleHeight,type Geography} from './geography';
import {createCanopyGeometry,createLeafTexture,leafLight} from './foliageGeometry';
import {lawn as jardin} from './places/jardinData';

export const foliageTime={value:0};
interface Vegetation {forests:number[][][];trees:number[][];vineyards:number[][][]}
interface Bounds {bounds:number[]}
// Exclude generated trees along the mapped right of way. Actual tree points
// take precedence over these estimated widths. Grid buckets limit startup cost.
function streetClearance(g:Geography){
 const cells=new Map<number,number[][]>();
 const key=(x:number,z:number)=>x*65536+z;
 for(const road of g.roads){
  if((road.tunnel&&road.tunnel!=='no')||(road.bridge&&road.bridge!=='no'))continue;
  const r=/path|steps|footway|cycleway/.test(road.kind)?1.65:/primary|secondary|trunk/.test(road.kind)?6.3:3.7;
  for(let i=1;i<road.points.length;i++){
   const [x,z]=road.points[i-1],[u,v]=road.points[i];
   const part=[x,z,u-x,v-z,r*r];
   for(let a=Math.floor((Math.min(x,u)-r)/32);a<=Math.floor((Math.max(x,u)+r)/32);a++)
    for(let b=Math.floor((Math.min(z,v)-r)/32);b<=Math.floor((Math.max(z,v)+r)/32);b++){
     const cell=key(a,b);
     if(!cells.has(cell))cells.set(cell,[]);
     cells.get(cell)!.push(part);
    }
  }
 }
 return (x:number,z:number)=>cells.get(key(Math.floor(x/32),Math.floor(z/32)))?.some(([a,b,u,v,r])=>{
  const t=THREE.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);
  return (x-a-u*t)**2+(z-b-v*t)**2<r;
 });
}
function inside(x:number,z:number,p:number[][]){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
export function createVegetation(g:Geography,data:Vegetation,buildings:{buildings:Bounds[]},treeTemplates:THREE.BufferGeometry[]){
 const occupied=new Map<string,number[][]>();
 for(const {bounds:b} of buildings.buildings){for(let x=Math.floor((b[0]-3)/30);x<=Math.floor((b[3]+3)/30);x++)for(let z=Math.floor((b[2]-3)/30);z<=Math.floor((b[5]+3)/30);z++){const key=`${x},${z}`;if(!occupied.has(key))occupied.set(key,[]);occupied.get(key)!.push(b);}}
 const hitsBuilding=(x:number,z:number)=>(occupied.get(`${Math.floor(x/30)},${Math.floor(z/30)}`)||[]).some(b=>x>b[0]-3&&x<b[3]+3&&z>b[2]-3&&z<b[5]+3);
 let seed=71;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const locations:number[][]=[];const used=new Set<string>();
 // The esplanade's mapped planters and promenade have their own scaled crowns.
 const managedPlanting=(x:number,z:number)=>
  (Math.abs(.86*(x-1037)-.51*(z+245)+4)<15&&Math.abs(.51*(x-1037)+.86*(z+245))<13)||
  (Math.abs(.883*(x-733)-.47*(z+33))<30&&Math.abs(.47*(x-733)+.883*(z+33))<12)||
  (x>107&&x<281&&Math.abs((x-116)*.54346+(z-194)*.83945+17.68)<5.1)||
  (x>-69&&x<99&&z>(x<1?130:175-x*.055)&&z<193)||
  (x>385&&x<690&&z<-182&&z>-440&&inside(x,z,jardin));
 const onStreet=streetClearance(g);
 function add(x:number,z:number,forest=false,mapped=false){
  const t=g.terrain;
  if(x<t.minX||z<t.minZ||x>t.minX+t.width||z>t.minZ+t.depth||managedPlanting(x,z)||hitsBuilding(x,z))return;
  if(!mapped&&onStreet(x,z))return;
  const key=`${Math.round(x/5)},${Math.round(z/5)}`;
  if(used.has(key))return;
  const y=sampleHeight(g,x,z,true);
  if(y<.6)return;
  used.add(key);locations.push([x,y,z,forest?1:0]);
 }
 for(const [x,z] of data.trees)add(x,z,false,true);
 for(const poly of [...g.parks||[],...data.forests]){const forest=data.forests.includes(poly);const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);const minX=Math.max(g.terrain.minX,Math.min(...xs)),maxX=Math.min(g.terrain.minX+g.terrain.width,Math.max(...xs));const minZ=Math.max(g.terrain.minZ,Math.min(...zs)),maxZ=Math.min(g.terrain.minZ+g.terrain.depth,Math.max(...zs));const step=forest?19:14;for(let x=minX;x<maxX;x+=step)for(let z=minZ;z<maxZ;z+=step){const px=x+random()*step,pz=z+random()*step;if(locations.length<26000&&inside(px,pz,poly))add(px,pz,forest);}}
 const group=new THREE.Group(),dummy=new THREE.Object3D();
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,map:createLeafTexture(),alphaTest:.4,side:THREE.DoubleSide,vertexColors:true});
 material.onBeforeCompile=s=>{s.uniforms.uFoliageTime=foliageTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uFoliageTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 transformed.x+=sin(uFoliageTime*.7+instanceMatrix[3].x*.03+instanceMatrix[3].z*.02)*pow(max(0.,position.y+.6),2.)*.025;
 #endif`);
 leafLight(s);
 };
 const species=locations.map(([x,,z,forest])=>forest&&Math.sin(x*.017+z*.031)>.2?1:0);
 const templates=[false,true].map(conifer=>{
  const full=createCanopyGeometry(conifer);
  const p=full.attributes.position;
  const tint=new THREE.BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
   const h=THREE.MathUtils.clamp(.5+.62*p.getY(i),0,1);
   tint.setXYZ(i,.51+h*.81,.63+h*.57,.55+h*.424);
  }
  full.setAttribute('color',tint);
  // Thin the sprays across all heights, keeping the same outline and tint.
  const far=full.clone();
  far.setIndex(Array.from(full.index!.array).filter((_,i)=>Math.floor(i/6)%2===0));
  treeTemplates.push(full,far);
  return {full,far};
 });
 // Local batches let the frustum discard entire hillsides behind the camera.
 const cells=new Map<string,{kind:number;count:number}>();
 const patchKeys=locations.map(([x,,z],i)=>{
  const kind=species[i],key=kind+'/'+Math.floor(x/480)+'/'+Math.floor(z/480);
  const cell=cells.get(key)??{kind,count:0};
  cell.count++;cells.set(key,cell);
  return key;
 });
 const patches=new Map(Array.from(cells,([key,{kind,count}])=>{
  const {full,far}=templates[kind];
  const crown=new THREE.InstancedMesh(full,material,count);
  crown.name=kind?'Conifers':'Deciduous trees';
  crown.count=0;crown.castShadow=true;crown.userData.excludeFromAO=true;
  group.add(crown);
  return [key,{crown,full,far}] as const;
 }));
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.3,1,5),new THREE.MeshStandardMaterial({color:0x6d604e}),locations.length);
 const forked=locations.map(([x,,z,forest])=>!forest&&x>-1200&&x<1590&&z> -876&&z<299);
 const forks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.34,1,1,5,1,true),trunks.material,forked.filter(Boolean).length*3);
 forks.name='Park tree branches';forks.count=0;
 const axis=new THREE.Vector3(0,1,0),limb=new THREE.Vector3(),branch=new THREE.Object3D();
 locations.forEach(([x,y,z,forest],i)=>{
  // A position seed keeps adjacent trees stable when editing a path.
  seed=(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663))>>>0;
  const h=(forest?11:7)+random()*(forest?10:7);
  const kind=species[i],{crown}=patches.get(patchKeys[i])!,index=crown.count++;
  // Illustrative forms, not a botanical inventory. Keep neighbouring
  // groups related, with a mix of spreading planes and upright lime trees.
  const plane=!kind&&Math.sin(x*.065+z*.031)+random()>.36;
  const spread=kind?.23:plane?.405+random()*.095:.295+random()*.085;
  const rise=kind?.53:plane?.30+random()*.069:.37+random()*.096;
  dummy.rotation.y=random()*Math.PI*2;
  dummy.position.set(x,y+h*(kind?.61:plane?.68:.72),z);
  dummy.scale.set(h*spread,h*rise,h*spread*(.78+random()*.33));
  dummy.updateMatrix();crown.setMatrixAt(index,dummy.matrix);
  const hue=(kind?.339:plane?.226:.194)+random()*.045;
  crown.setColorAt(index,new THREE.Color().setHSL(hue,kind?.31:.36+random()*.18,
   (kind?.135:plane?.201:.224)+random()*.079));
  dummy.position.y=y+h*.28-.12;dummy.scale.set(h*.084,h*.56+.24,h*.084);
  dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  if(forked[i])for(let j=0;j<3;j++){
   const angle=dummy.rotation.y+j*2.0944+i*.131;
   const r=h*spread*(.41+.07*j);
   limb.set(Math.cos(angle)*r,h*(.242+j*.023),Math.sin(angle)*r);
   branch.position.set(x,y+h*(.286+.042*j),z).addScaledVector(limb,.5);
   branch.scale.set(.015*h,limb.length(),.015*h);
   branch.quaternion.setFromUnitVectors(axis,limb.normalize());
   branch.updateMatrix();forks.setMatrixAt(forks.count++,branch.matrix);
  }
 });
 // Keep the forest edges irregular without moving any surveyed trees.
 // Small groups reuse the moving-view crown geometry and light model.
 const undergrowth=new THREE.InstancedMesh(templates[0].far,material,1800);
 undergrowth.count=0;undergrowth.name='Forest undergrowth';
 undergrowth.userData.excludeFromAO=true;
 for(const [x,y,z,forest] of locations){
  if(!forest||y<38||Math.sin(x*.28+z*.11)<.33)continue;
  for(let i=0;i<3&&undergrowth.count<1800;i++){
   const a=x+z+i*.87,u=x+Math.sin(a)*4,v=z+Math.cos(a)*4;
   if(onStreet(u,v)||hitsBuilding(u,v)||managedPlanting(u,v))continue;
   const r=1.26+.58*Math.cos(u*2+v);
   dummy.position.set(u,sampleHeight(g,u,v,true)+r*.41,v);
   dummy.rotation.y=a;dummy.scale.set(1.6*r,r,1.24*r);dummy.updateMatrix();
   undergrowth.setMatrixAt(undergrowth.count,dummy.matrix);
   undergrowth.setColorAt(undergrowth.count++,new THREE.Color().setHSL(.18+.03*i,.41,.151+.047*i));
  }
 }
 if(undergrowth.count)group.add(undergrowth);
 for(const {crown} of patches.values())crown.computeBoundingSphere();
 function updateCrowns(camera:THREE.PerspectiveCamera,moving:boolean){
  const scale=Math.tan(camera.fov*Math.PI/360)/.445;
  for(const {crown,full,far} of patches.values()){
   const distance=crown.boundingSphere!.distanceToPoint(camera.position)*scale;
   crown.geometry=moving&&distance>(crown.geometry===far?185:225)?far:full;
  }
 }
 // Keep the canopy shadow connected to the ground even with occlusion off.
 trunks.castShadow=true;
 trunks.receiveShadow=forks.receiveShadow=true;
 group.add(trunks,forks);group.userData.count=locations.length;
 return Object.assign(group,{updateCrowns});
}
