import * as THREE from 'three';
import {createCanopyGeometry,createLeafTexture,leafLight} from './foliageGeometry';
import {sampleHeight,type Geography} from '../data/geography';
import {lanterns,lampsOn} from '../rendering/hillLight';
import {glazing} from '../buildings/glazing';

interface Chart {
 n:[number,number];windows:number[][];doors:number[][];triangles:number[];
}
export interface District {
 houses:{id:string;charts:Chart[];stacks:number[][];dormers:number[][]}[];
 trees:number[][];shrubs:number[][];
}
const V=THREE.Vector3;
function randomSequence(seed:number){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

/** Batch all repeated parts of a material into a single draw. */
class Parts {
 matrices:THREE.Matrix4[]=[];
 colors:THREE.Color[]=[];
 add(center:THREE.Vector3,size:THREE.Vector3,color:number|THREE.Color,rotation:number|THREE.Quaternion=0){
  const q=typeof rotation==='number'?new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),rotation):rotation;
  this.matrices.push(new THREE.Matrix4().compose(center,q,size));
  this.colors.push(new THREE.Color(color));
 }
 build(name:string,geometry:THREE.BufferGeometry,material:THREE.Material){
  const mesh=new THREE.InstancedMesh(geometry,material,this.matrices.length);
  this.matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,this.colors[i]);});
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
 }
}

// The mapped garden rim is sampled on a roughly 70 cm grid. Fit a local
// axis through adjacent samples, including diagonals, for a clipped run.
function borderAngle(x:number,z:number,points:number[][]){
 let along=0,cross=0;
 for(const [u,v] of points){
  const dx=u-x,dz=v-z;
  if(dx*dx+dz*dz>1.05**2)continue;
  along+=dx*dx-dz*dz;
  cross+=2*dx*dz;
 }
 return -.5*Math.atan2(cross,along);
}

export function plantDistrict(data:District,g:Geography,group:THREE.Object3D){
 const flowers=new Parts(),random=randomSequence(4251);
 // Keep all sprays of one tree together, even when it straddles a cell edge.
 const cells=new Map<string,{wood:Parts;leaves:Parts}>();
 function cell(x:number,z:number){
  const key=Math.floor((x+285)/380)+','+Math.floor((z+290)/380);
  if(!cells.has(key))cells.set(key,{wood:new Parts(),leaves:new Parts()});
  return cells.get(key)!;
 }
 function branch(wood:Parts,a:THREE.Vector3,b:THREE.Vector3,r:number){
  const v=b.clone().sub(a);
  const q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),v.clone().normalize());
  wood.add(a.clone().lerp(b,.5),new V(r,v.length(),r),0x76604a,q);
 }
 for(const [x,z,radius,form] of data.trees){
  const {leaves,wood}=cell(x,z);
  const r=Math.hypot(x+122.77,z+168.6)<.3?.93:radius;
  const broad=form===1;
  const base=new V(x,sampleHeight(g,x,z,true)-.18,z);
  const h=2.7+r*((broad?1.71:1.47)+random()*.72);
  const stem=base.clone().add(new V(.18,h*.41,-.12));
  branch(wood,base,stem,r*.07);
  const hue=(broad?.189:.216)+random()*.054;
  const aspect=1+.21*Math.sin(x*.83+z);
  const lean=.19*r*Math.sin(x*.24-z*.37);
  for(let i=0;i<19;i++){
   const a=i*2.39996+random()*.3,t=i/19;
   const lobe=Math.sin(3*a+x*.4)+.55*Math.cos(5*a-z*.55);
   const spread=r*((broad?.59:.48)+random()*.34+.12*lobe)*Math.sqrt(1-t*t);
   const end=base.clone().add(new V(Math.cos(a)*spread*aspect+lean*t,
    h*.69+((t-.5)*(broad?1.06:1.42)+.122*lobe)*r,Math.sin(a)*spread/aspect));
   const fork=base.clone().lerp(stem,.72+random()*.28);
   const joint=fork.clone().lerp(end,.56);
   joint.y+=random()*.42;
   branch(wood,fork,joint,r*.026);branch(wood,joint,end,r*.015);
   const size=r*(.37+random()*.19);
   if(broad){
    const tip=end.clone().add(new V(Math.cos(a+.4)*.86,1.14,Math.sin(a+.4)*.86));
    branch(wood,joint,tip,.048);
    leaves.add(tip,new V(size*.83,size*.88,size*.81),new THREE.Color().setHSL(hue,.41,.18+t*.084),a+.84);
   }
   leaves.add(end,new V(size*1.13,size*(1.03+.16*lobe),size),
    new THREE.Color().setHSL(hue+random()*.018-.029*t,.39+random()*.18,.096+t*.137+random()*.042),a);
  }
 }
 for(const [x,z] of data.shrubs){
  const {leaves}=cell(x,z);
  const cloister=x< -166&&z< -178;
  // Overlap neighbouring crowns on the planted border while keeping the
  // clipped cloister hedge lower than the flower beds outside the walls.
  const r=cloister?.54+random()*.065:.61+random()*.17;
  const y=sampleHeight(g,x,z,true);
  const growth=Math.sin(x*.91+z*.63);
  const height=cloister?.39:r*(.89+.13*growth);
  const angle=borderAngle(x,z,data.shrubs);
  const size=cloister?new V(.84,height,.52):new V(r*1.13,height,r*.92);
  const shade=cloister?.155+.013*growth:.17+.024*growth;
  leaves.add(new V(x,y+height*.48,z),size,
   new THREE.Color().setHSL((cloister?.245:.19)+random()*.042,.45,shade+random()*.035),
   angle+(random()-.5)*(cloister?.14:1.1));
  if(x> -133&&z> -182){
   const hue=[0xb45160,0xeee3bb,0x9577ad][Math.floor(random()*3)];
   for(let i=0;i<8;i++){
    // Paired florets follow the shrub surface instead of a level ring.
    const a=angle+i*1.57+random()*.42;
    const reach=i<4?.32:.23;
    const scale=.048+random()*.035;
    flowers.add(new V(x+reach*Math.cos(a),y+height*(i<4?.94:1.11),z+reach*Math.sin(a)),
     new V(scale,scale*.83,scale),hue);
   }
  }
 }
 const foliage=new THREE.MeshStandardMaterial({
  map:createLeafTexture(),alphaTest:.37,roughness:.91,side:THREE.DoubleSide
 });
 foliage.onBeforeCompile=leafLight;
 const bark=new THREE.MeshStandardMaterial({roughness:1});
 const full=createCanopyGeometry(),medium=createCanopyGeometry(false,20),far=createCanopyGeometry(false,12);
 const limbs=new THREE.CylinderGeometry(.54,1,1,7),thin=new THREE.CylinderGeometry(.54,1,1,4,1,true);
 const patches=Array.from(cells.values(),({leaves,wood})=>{
  const canopy=leaves.build('Terrace foliage',full,foliage);
  const branches=wood.build('Terrace branches',limbs,bark);
  canopy.userData.excludeFromAO=branches.userData.excludeFromAO=true;
  group.add(canopy,branches);
  canopy.computeBoundingSphere();
  return {canopy,branches,bounds:canopy.boundingSphere!};
 });
 group.add(flowers.build('Garden flowers',new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial()));
 group.userData.districtTrees=data.trees.length;
 group.userData.broadTrees=data.trees.filter(tree=>tree[3]===1).length;
 return (camera:THREE.PerspectiveCamera,moving:boolean,maximum:boolean)=>{
  const scale=Math.tan(camera.fov*Math.PI/360)/.445;
  for(const {canopy,branches,bounds} of patches){
   // Measure from the near side of the whole patch so foreground trees
   // retain their full detail even in a narrow, zoomed-in view.
   const distance=bounds.distanceToPoint(camera.position)*scale;
   canopy.geometry=maximum?full:distance>420||moving&&distance>135?far:moving||distance>175?medium:full;
   branches.geometry=maximum||!moving&&distance<140?limbs:thin;
  }
 };
}

export function streetLanterns(g:Geography){
 const metal=new Parts(),glass=new Parts(),group=new THREE.Group();
 for(const [x,z] of lanterns){
  const y=sampleHeight(g,x,z,true);
  const part=(h:number,r:number,height:number)=>metal.add(new V(x,y+h,z),new V(r,height,r),0x303835);
  part(.27,.13,.78);part(1.84,.054,3.32);part(3.36,.22,.095);part(3.93,.29,.11);part(4.04,.15,.17);
  glass.add(new V(x,y+3.65,z),new V(.34,.49,.34),0xf3dfb1,Math.PI/4);
  for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   metal.add(new V(x+Math.sin(a)*.235,y+3.65,z+Math.cos(a)*.235),new V(.019,.55,.019),0x303835);
  }
 }
 const glow=new THREE.MeshStandardMaterial({roughness:.34});
 glow.onBeforeCompile=s=>{
  s.uniforms.uLamps=lampsOn;
  s.fragmentShader='uniform float uLamps;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.57,.22)*uLamps*6.;');
 };
 group.name='Hill lanterns';
 group.add(metal.build('Lamp posts',new THREE.CylinderGeometry(.82,1,1,8),new THREE.MeshStandardMaterial()),
  glass.build('Lantern glass',new THREE.BoxGeometry(),glow));
 return group;
}

export function dressHouses(data:District,night:{value:number}){
 const trim=new Parts();
 const solid=new Parts(),slats=new Parts(),windows=new Parts(),lit=new Parts(),random=randomSequence(127);
 const palette=[0x405e59,0x556b54,0x75483e,0x586875,0x73533e,0x395550];
 const stone=0xd4be94,wood=0xf2e9d5,iron=0x383930;
 for(const house of data.houses){
  for(const chart of house.charts){
   const [nx,nz]=chart.n,angle=Math.atan2(nx,nz);
   const shutter=palette[Math.floor(random()*palette.length)];
   function part(p:number[],u:number,v:number,d:number,w:number,h:number,depth:number,color:number,batch=solid){
    batch.add(new V(p[0]+nz*u+nx*d,p[1]+v,p[2]-nx*u+nz*d),new V(w,h,depth),color,angle);
   }
   for(const p of chart.windows){
    part(p,0,.88,.036,1.26,1.89,.06,0x554733);
    part(p,0,.88,.077,1.05,1.72,.04,random()>.55?0x435865:0x293c46,random()>.63?lit:windows);
    part(p,0,-.045,.196,1.54,.102,.415,stone);
    part(p,0,-.144,.122,1.39,.096,.267,0xb49c75);
    part(p,0,1.84,.147,1.46,.184,.31,stone);
    part(p,0,1.965,.17,1.54,.066,.37,0xe2cba0);
    part(p,0,.88,.124,.067,1.75,.07,wood,trim);
    for(const h of [.43,.88,1.33])part(p,0,h,.117,1.06,.036,.05,wood,trim);
    for(const s of [-1,1]){
     part(p,s*.615,.88,.133,.137,1.79,.285,stone);
     part(p,s*.525,.88,.113,.049,1.75,.108,wood,trim);
     if(!p[3])continue;
     part(p,s*.962,.88,.079,.518,1.74,.105,0x302e26);
     for(const edge of [-1,1])part(p,s*.962+edge*.23,.88,.125,.067,1.78,.127,shutter);
     for(const dy of [.07,.88,1.69])part(p,s*.962,dy,.144,.407,.146,.089,shutter);
     for(const dy of [.085,1.675])part(p,s*.964,dy,.20,.45,.035,.029,iron,trim);
     // Only the outward face of each louvre is visible against its backing.
     const tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.62,angle,0,'YXZ'));
     const finish=new THREE.Color(shutter).multiplyScalar(1.36);
     for(let j=0;j<14;j++){
      const u=s*.962,d=.155;
      slats.add(new V(p[0]+nz*u+nx*d,p[1]+.19+j*.106,p[2]-nx*u+nz*d),new V(.401,.106,1),finish,tilt);
     }
    }
   }
   for(const p of chart.doors){
    part(p,0,1.21,.08,1.37,2.55,.18,0x563c2a);
    for(const s of [-1,1]){
     part(p,s*.756,1.21,.163,.19,2.53,.34,stone);
     for(const dy of [.6,1.6])part(p,s*.32,dy,.196,.51,.85,.065,0x73503a);
    }
    part(p,0,2.29,.19,1.22,.31,.07,0x22313b,lit);
    part(p,0,2.58,.19,1.82,.21,.39,stone);
    part(p,0,.05,.28,1.76,.19,.57,stone);
    part(p,.12,1.03,.26,.055,.27,.09,0xaa8a45);
   }
  }
  for(const [x,y,z] of house.stacks){
   solid.add(new V(x,y+.22,z),new V(.81,2.32,.68),0xc4b299,.47);
   solid.add(new V(x,y+1.4,z),new V(1.01,.16,.88),0x795041,.47);
   for(const side of [-1,1])solid.add(new V(x+side*.17,y+1.59,z),new V(.22,.28,.25),0x6d4231);
  }
  for(const [x,y,z,nx,nz] of house.dormers){
   const angle=Math.atan2(nx,nz);
   solid.add(new V(x,y-.16,z),new V(1.23,1.68,1.74),0xd4bea0,angle);
   windows.add(new V(x+.885*nx,y+.12,z+.885*nz),new V(.86,.86,.07),0x30404c,angle);
   solid.add(new V(x+.93*nx,y+.12,z+.93*nz),new V(.06,.89,.065),wood,angle);
   solid.add(new V(x+.93*nx,y-.36,z+.93*nz),new V(1.16,.1,.29),stone,angle);
   const pitch=new THREE.Quaternion().setFromEuler(new THREE.Euler(.15,angle,0,'YXZ'));
   solid.add(new V(x,y+.77,z),new V(1.5,.145,2.22),0x744533,pitch);
  }
 }
 const group=new THREE.Group(),box=new THREE.BoxGeometry();
 group.name='Old town joinery';
 const paint=new THREE.MeshStandardMaterial({roughness:.87});
 const louvers=slats.build('Painted shutter slats',new THREE.PlaneGeometry(),paint);
 louvers.castShadow=false;
 group.add(louvers);
 const glass=new THREE.MeshStandardMaterial({roughness:.23,metalness:.12});
 const glow=glass.clone();
 for(const material of [glass,glow])material.onBeforeCompile=s=>{
  s.uniforms.uEvening=night;
  s.uniforms.uOccupied={value:material===glow?1:0};
  s.fragmentShader=glazing+'uniform float uEvening,uOccupied;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 panePosition=cameraPosition-inverseTransformDirection(vViewPosition,viewMatrix)*length(vViewPosition);
   totalEmissiveRadiance+=windowSky(panePosition,inverseTransformDirection(normal,viewMatrix),uEvening);
   totalEmissiveRadiance+=vec3(1.,.54,.196)*uEvening*1.65*uOccupied;`);
 };
 // Tail instances are 3–7 cm wide. Keep the full bounds even when omitted.
 const coarse=solid.matrices.length;
 solid.matrices.push(...trim.matrices);
 solid.colors.push(...trim.colors);
 const frames=solid.build('Sills, shutters and entrances',box,paint);
 frames.computeBoundingSphere();
 const full=frames.count;
 const updateTrim=(camera:THREE.PerspectiveCamera,maximum:boolean,scale:number)=>{
  const distance=frames.boundingSphere!.distanceToPoint(camera.position)*scale;
  group.visible=maximum||distance<(group.visible?590:531);
  louvers.visible=maximum||distance<(louvers.visible?190:171);
  frames.count=maximum||distance<(frames.count===full?100:90)?full:coarse;
 };
 group.add(frames,windows.build('Casements',box,glass),lit.build('Evening windows',box,glow));
 return {group,updateTrim};
}
