import * as T from 'three';
import type {BuildingRecord} from './buildingTypes';

// Illustrative roof furniture, anchored on the largest suitable measured slope.
// Keep the old town, individually modelled roofs and landmark silhouettes clear.
export function chimneyStacks(buildings:BuildingRecord[],roofs:T.BufferGeometry,excluded:Set<string>){
 const p=roofs.getAttribute('position'),seed=roofs.getAttribute('aBuildingSeed');
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
 const blocks:{matrix:T.Matrix4;color:number}[]=[];
 const part=new T.Object3D(),up=new T.Vector3(0,1,0);
 for(const building of buildings){
  if(excluded.has(building.id))continue;
  const [west,base,north,east,top,south]=building.bounds;
  const x=(west+east)/2,z=(north+south)/2;
  if(x< -1870||x>1710||z< -1020||z>700)continue;
  if(x> -312&&x<440&&z> -420&&z<220)continue;
  if(top-base<8||top-base>31||east-west>41||south-north>41)continue;
  const {firstVertex,vertexCount}=building.meshes.roofs;
  const key=seed.getX(firstVertex);
  if(!(key>.18))continue;
  let best=35,angle=0,slope=-1;
  const centre=new T.Vector3();
  for(let i=firstVertex;i<firstVertex+vertexCount;i+=3){
   a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
   const max=Math.max(a.y,b.y,c.y);
   if(max<top-1.3)continue;
   n.crossVectors(b.sub(a),c.sub(a));
   const area=Math.abs(n.y);
   if(area<=best)continue;
   const pitch=area/n.length();
   if(pitch<.63||pitch>.957)continue;
   best=area;
   slope=i;
   centre.copy(a).addScaledVector(b,1/3).addScaledVector(c,1/3);
   angle=Math.atan2(n.x,n.z);
  }
  if(best===35)continue;
  const h=1.24+key*.89;
  const block=(dx:number,y:number,w:number,d:number,height:number,color:number)=>{
   part.position.set(dx,y,0).applyAxisAngle(up,angle).add(centre);
   part.rotation.y=angle;part.scale.set(w,height,d);part.updateMatrix();
   blocks.push({matrix:part.matrix.clone(),color});
  };
  block(0,(h-.81)/2,.88,.59,h+.81,key>.53?0xb99978:0xa66e54);
  block(0,h,.99,.74,.13,0xe1c6a0);
  for(const dx of [-.25,.25])block(dx,h+.227,.25,.28,.36,0x695a50);
  block(0,h+.45,1.11,.82,.125,key>.67?0x505657:0x724431);
  if(best<46)continue;
  // Require the flashing and all four corners to fit the measured triangle.
  a.fromBufferAttribute(p,slope);b.fromBufferAttribute(p,slope+1);c.fromBufferAttribute(p,slope+2);
  const triangle=new T.Triangle(a,b,c);
  triangle.getNormal(n);
  if(n.y<0)n.negate();
  const across=new T.Vector3().crossVectors(up,n).normalize();
  const down=new T.Vector3().crossVectors(across,n);
  const axes=new T.Matrix4().makeBasis(across,n,down);
  blocks.push({matrix:axes.clone().scale(new T.Vector3(1.122,.132,1.148)).setPosition(centre),color:0x545453});
  for(const side of [-1,1]){
   const anchor=[.73,1.52,.04,-.95].map(v=>centre.clone().addScaledVector(across,1.624*side).addScaledVector(down,v))
    .find(point=>[-1,1].every(s=>[-1,1].every(t=>triangle.containsPoint(
     point.clone().addScaledVector(across,.649*s).addScaledVector(down,.878*t)))));
   if(!anchor)continue;
   // Substitute a zinc-capped dormer for selected steep skylights. The
   // footprint stays inside the same checked rectangle on the pitch.
   if(n.y<.83&&key>.55){
    const outward=new T.Vector3(n.x,0,n.z).normalize();
    const basis=new T.Matrix4().makeBasis(across,up,outward);
    const run=1.54*n.y,rise=1.54*Math.hypot(n.x,n.z);
    const front=anchor.clone().addScaledVector(down,.77);
    const panel=(z:number,y:number,w:number,height:number,d:number,color:number)=>{
     const origin=front.clone().addScaledVector(outward,z);origin.y+=y;
     blocks.push({matrix:basis.clone().scale(new T.Vector3(w,height,d)).setPosition(origin),color});
    };
    panel(-run/2,rise/2,1.12,rise+.15,run,0xbab19e);
    panel(-run/2,rise+.12,1.26,.105,run+.12,0x535959);
    panel(.018,.51,.86,.75,.045,0x263b46);
    panel(.048,.51,.046,.76,.04,0xe1d5ba);
    panel(.045,.103,1.04,.067,.13,0x777875);
    continue;
   }
   const light=(u:number,v:number,y:number,w:number,d:number,depth:number,color:number)=>{
    const location=anchor.clone().addScaledVector(across,u).addScaledVector(down,v).addScaledVector(n,y);
    blocks.push({matrix:axes.clone().scale(new T.Vector3(w,depth,d)).setPosition(location),color});
   };
   light(0,0,.045,1.29,1.74,.111,0x5d5a54);
   light(0,0,.136,1.087,1.53,.118,0xcabfae);
   light(0,0,.198,.94,1.366,.035,0x344856);
   light(0,0,.228,.039,1.372,.036,0xadaaa2);
   light(0,-.39,.227,.95,.052,.041,0xadaaa2);
  }
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.93}),blocks.length);
 mesh.name='Residential chimney stacks';
 const color=new T.Color();
 blocks.forEach(({matrix,color:tint},i)=>{
  mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));
 });
 mesh.castShadow=mesh.receiveShadow=true;
 return mesh;
}
