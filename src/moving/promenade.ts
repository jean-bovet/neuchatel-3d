import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Kit,iron,type P} from '../places/shared/kit';
import {sampleHeight,type Geography} from '../data/geography';

// Wheels, legs and cranks are shared across all four bicycles. Coordinates
// here are relative to the bottom of a bicycle, heading along local +x.
function cycleMotion(path:T.Group,g:Geography,dusk:{value:number}){
 const rim=new Kit(g);
 rim.add(new T.TorusGeometry(.327,.023,7,32),[0,0,0],0x252528);
 rim.add(new T.TorusGeometry(.299,.012,5,32),[0,0,0],0xb9b6ac);
 rim.bar([0,0,-.067],[0,0,.067],.033,iron);
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8;
  rim.bar([0,0,j%2?.036:-.036],[.299*Math.cos(a),.299*Math.sin(a),0],.005,0xacaeb2,4);
 }
 rim.box([.27,0,0],[.043,.091,.019],0xf3af35);
 const wheel=rim.build('Rim',dusk).children[0] as T.Mesh;
 const wheels=new T.InstancedMesh(wheel.geometry,wheel.material,8);
 const legs=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({roughness:.87}),4*2*6);
 const shade=new T.InstancedMesh(new T.CircleGeometry(1,16).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0x251f1c,transparent:true,opacity:.21,depthWrite:false}),4);
 wheels.name='Bicycle wheels';legs.name='Bicycle pedals and legs';shade.name='Bicycle contact';
 const part=new T.Object3D(),world=new T.Matrix4(),color=new T.Color();
 for(const mesh of [wheels,legs,shade]){
  path.add(mesh);mesh.boundingSphere=new T.Sphere(new T.Vector3(103,1,-15),106);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 const travel=4;
 let painted=false;
 return (riders:T.Group[],time:number)=>{
  let n=0;
  for(const [i,bike] of riders.entries()){
   const d=i%2?-1:1;
   const angle=i*1.47-time*travel/(.35*2.58);
   bike.position.set(T.MathUtils.euclideanModulo(110+51*i+d*time*travel,206),0,-14.94+d*.61);
   bike.rotation.set(.021*Math.sin(angle),d<0?Math.PI:0,0,'YXZ');
   bike.updateMatrix();
   part.position.copy(bike.position);part.position.y=.008;
   part.rotation.set(0,0,0);part.scale.set(.94,1,.19);part.updateMatrix();
   shade.setMatrixAt(i,part.matrix);
   part.scale.setScalar(1);
   for(let j=0;j<2;j++){
    part.position.set(j?.52:-.52,.35,0);part.rotation.z=-time*travel/.35;
    part.updateMatrix();wheels.setMatrixAt(2*i+j,world.multiplyMatrices(bike.matrix,part.matrix));
   }
   function oval(x:number,y:number,z:number,w:number,h:number,b:number,c:number,rotation=0){
    part.position.set(x,y,z);part.scale.set(w,h,b);part.rotation.z=rotation;part.updateMatrix();
    legs.setMatrixAt(n,world.multiplyMatrices(bike.matrix,part.matrix));
    if(!painted)legs.setColorAt(n,color.setHex(c));
    n++;
   }
   function link(ax:number,ay:number,bx:number,by:number,z:number,r:number,c:number){
    oval((ax+bx)/2,(ay+by)/2,z,r,Math.hypot(ax-bx,ay-by)/2+r*.49,r,c,Math.atan2(ax-bx,by-ay));
   }
   for(const s of [-1,1]){
    const px=.171*s*Math.cos(angle),py=.32+.171*s*Math.sin(angle);
    const ax=px-.058,ay=py+.089,hx=-.19,hy=.986;
    // The forward intersection of two equal-length circles is the knee.
    const dx=ax-hx,dy=ay-hy,L=Math.hypot(dx,dy);
    const k=Math.sqrt(.432**2-L*L/4)/L;
    const kx=(ax+hx)/2-k*dy,ky=(ay+hy)/2+k*dx;
    const z=.129*s;
    link(0,.32,px,py,.076*s,.023,0x4b525a);
    oval(px,py,z,.066,.018,.067,0x31383a);
    link(hx,hy,kx,ky,z,.089,0x303644);
    oval(kx,ky,z,.066,.074,.068,0x373b42);
    link(kx,ky,ax,ay,z,.063,0x3e4854);
    oval(px-.002,py+.057,z,.131,.05,.061,0xeee6d8,-.13);
   }
  }
  painted=true;
  for(const mesh of [wheels,legs,shade])mesh.instanceMatrix.needsUpdate=true;
 };
}

export function cyclists(group:T.Group,g:Geography,dusk:{value:number}){
 const path=deck(group);
 const riders=[0x9f3727,0xffba40,0x287883,0xe3e6db].map((shirt,i)=>{
  const k=new Kit(g),skin=0xb87a54;
  const seat:P=[-.21,.95,0],stem:P=[.43,.85,0],hub:P=[-.52,.35,0],crank:P=[0,.32,0];
  k.box([-.21,.956,0],[.273,.061,.173],0x3c2b24);
  k.add(new T.TorusGeometry(.096,.012,5,24),[0,.32,.049],iron);
  k.bar([-.52,.4,.049],[0,.416,.049],.008,iron);
  k.bar([-.52,.298,.049],[0,.224,.049],.008,iron);
  k.box([-.57,.764,0],[.065,.046,.081],0xdc4529);
  k.bar([-.68,.735,0],[-.256,.735,0],.018,iron);
  k.bar([-.57,.731,0],hub,.015,iron);
  for(const [a,b] of [[seat,stem],[seat,hub],[hub,crank],[seat,crank],[crank,stem],[stem,[.52,.35,0]]] as [P,P][])k.bar(a,b,.026,i%2?iron:0x3888b3);
  k.bar(stem,[.38,1.1,0],.023,iron);
  k.bar([.38,1.1,-.24],[.38,1.1,.24],.025,iron);
  k.box([.45,1,0],[.09,.074,.07],0xfdf4dc,'lamp');
  const oval=(p:P,scale:P,c:number,angle=0)=>k.add(new T.SphereGeometry(1,12,8).scale(...scale).rotateZ(angle),p,c);
  oval([-.18,1.007,0],[.158,.119,.181],0x303644);
  oval([-.043,1.211,0],[.142,.309,.196],shirt,-.594);
  oval([-.188,1.316,0],[.089,.211,.151],i%2?0x846045:0x313943,-.59);
  k.bar([.064,1.38,0],[.125,1.49,0],.076,skin);
  oval([.153,1.541,0],[.119,.149,.113],skin,-.16);
  oval([.265,1.536,0],[.029,.032,.026],skin);
  oval([.113,1.577,0],[.111,.114,.118],0x46362f);
  oval([.136,1.641,0],[.164,.092,.141],i%2?iron:0xdce1e2,-.145);
  oval([.251,1.622,0],[.087,.017,.138],iron,-.145);
  for(const s of [-1,1]){
   oval([.199,1.561,.089*s],[.067,.033,.029],0x1c2c35,-.08);
   oval([.103,1.665,.119*s],[.076,.023,.015],iron,-.145);
   k.bar([.13,1.625,.107*s],[.212,1.434,.079*s],.009,iron);
   k.bar([.025,1.357,.143*s],[.183,1.159,.204*s],.058,shirt);
   oval([.027,1.352,.141*s],[.069,.068,.061],shirt);
   k.bar([.179,1.17,.203*s],[.371,1.1,.203*s],.042,skin);
   oval([.383,1.104,.201*s],[.052,.044,.046],0x343336);
   if(i%2)k.box([-.554,.613,.109*s],[.271,.27,.129],0x78432e);
  }
  const bike=k.build('Vélo',dusk);
  bike.traverse(o=>o.castShadow=false);
  path.add(bike);bike.rotation.y=i%2?Math.PI:0;
  return bike;
 });
 const pose=cycleMotion(path,g,dusk);
 return (time:number)=>pose(riders,time);
}

// Local x follows the edge of the Osterwald deck. Leave room for benches and lamps.
export function deck(group:T.Group){
 const path=new T.Group();
 path.position.set(116,5.008,194);
 path.rotation.y=Math.atan2(112,173);
 group.add(path);
 return path;
}

export function marketWalk(group:T.Group,g:Geography){
 // Return through the open area short of the parasols. Both sides
 // of the loop keep clear of the counters and the cobbled drains.
 const points=[[-12,-8],[-10,-15],[-7.1,-24],[-4,-36],[-1.4,-49],
  [-2.7,-52],[-5.1,-50],[-8.1,-36],[-11.3,-24],[-14.2,-14],[-14.9,-8],[-13.6,-6.7]];
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true);
 curve.arcLengthDivisions=600;
 return walkers(group,{curve,g,offsets:[0,1.65,9,18,22,33,36,38,46,53,61,66,68,74,81,84.5]});
}

export function walkers(group:T.Group,route?:{curve:T.CatmullRomCurve3;g:Geography;offsets:number[]}){
 const count=route?.offsets.length??32,length=route?.curve.getLength()??206;
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,8,5),new T.MeshStandardMaterial({roughness:.9}),count*18);
 mesh.name=route?'Market walkers':'Promenade walkers';
 const path=route?group:deck(group);
 const frame=new T.Object3D(),composed=new T.Matrix4();
 const tangent=new T.Vector3();
 const bags=route?new T.InstancedMesh(mergeGeometries([
  new T.BoxGeometry(.33,.31,.135).translate(0,-.034,0),
  ...[-1,1].map(s=>new T.TorusGeometry(.089,.011,5,14,Math.PI).translate(0,.12,.048*s))
 ]),new T.MeshStandardMaterial({color:0xba875b}),count/2):null;
 if(bags){bags.name='Paper bags';path.add(bags);}
 path.add(mesh);
 // A local contact patch moves with each walker independently of cached sun shadows.
 const shadows=new T.InstancedMesh(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0x342a22,transparent:true,opacity:.21,depthWrite:false}),count);
 shadows.name=route?'Market contact':'Walker contact';path.add(shadows);
 // The city shadow map is cached. Moving objects must not leave frozen shadows.
 mesh.boundingSphere=route?new T.Sphere(new T.Vector3(-8,7,-29),27):new T.Sphere(new T.Vector3(103,1,-10),106);
 shadows.boundingSphere=mesh.boundingSphere.clone();
 if(bags)bags.boundingSphere=mesh.boundingSphere.clone();
 function place(){return route?composed.multiplyMatrices(frame.matrix,part.matrix):part.matrix;}
 const part=new T.Object3D(),color=new T.Color();
 const coats=[0x924736,0x305977,0xd8c595,0x28786b,0xb88232,0x544456,0xedeae0];
 let painted=false;
 return (time:number)=>{
  shadows.visible=mesh.visible;
  if(bags)bags.visible=mesh.visible;
  if(!mesh.visible||(painted&&mesh.userData.paused))return;
  let index=0;
  for(let i=0;i<count;i++){
   const dir=route||i%2?1:-1,scale=.92+.12*Math.sin(i*71)**2;
   const distance=T.MathUtils.euclideanModulo((route?.offsets[i]??i*12.81)+time*dir*1.31,length);
   // Ease out of the original photo pose into two passing lanes.
   const offset=.72+.58*Math.sin(i*3.76);
   const lane=T.MathUtils.lerp(offset,Math.max(.4,offset),T.MathUtils.smoothstep(time,4.5,4.9));
   const u=route?0:distance,v=route?0:-10.3+dir*lane;
   if(route){
    route.curve.getPointAt(distance/length,frame.position);
    route.curve.getTangentAt(distance/length,tangent);
    frame.position.y=sampleHeight(route.g,frame.position.x,frame.position.z,true)+.105;
    frame.rotation.y=Math.atan2(-tangent.z,tangent.x);
    frame.updateMatrix();
   }
   const period=1.05*scale;
   const cycle=time/period+i*.379,phase=cycle*Math.PI*2;
   const bob=.019*(1-Math.cos(2*phase)),hip=.905+bob;
   const coat=coats[i%7],skin=[0xb87a54,0x774731,0xe7ac82][i%3];
   function oval(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=0){
    part.position.set(u+x*scale*dir,y*scale,v+z*scale);
    part.rotation.z=r*dir;part.scale.set(w*scale,h*scale,d*scale);part.updateMatrix();
    mesh.setMatrixAt(index,place());
    if(!painted)mesh.setColorAt(index,color.setHex(c));
    index++;
   }
   function segment(ax:number,ay:number,bx:number,by:number,z:number,r:number,c:number){
    oval((ax+bx)/2,(ay+by)/2,z,r,Math.hypot(ax-bx,ay-by)*.5+.045,r,c,Math.atan2(ax-bx,by-ay));
   }
   part.position.set(u,.008,v);part.rotation.z=0;part.scale.set(.42*scale,1,.23*scale);part.updateMatrix();
   shadows.setMatrixAt(i,place());
   const trousers=[0x29313c,0x3a4653,0x3f3932,0x263439][i%4];
   oval(.012,1.178+bob,0,.152,.329,.215,coat,-.052);
   oval(0,.97+bob,0,.144,.162,.191,coat);
   oval(.026,1.484+bob,0,.083,.11,.08,skin);
   oval(.053,1.634+bob,0,.118,.153,.108,skin);
   oval(.015,1.714+bob,0,.131,.092,.124,i%3?0x3e3029:0x955e34);
   if(i%3)oval(-.142,1.218+bob,0,.092,.209,.142,0x2d3237,-.09);
   else oval(-.04,1.616+bob,0,.072,.135,.114,0x955e34);
   for(const side of [-1,1]){
    // Keep the planted foot still in world space for half a cycle.
    const step=(cycle+(side===1?.5:0))%1,flight=Math.max(0,(step-.5)*2);
    const stride=1.31*period/scale*.25;
    const ankle=step<.5?stride*(1-4*step):-stride*Math.cos(flight*Math.PI);
    const lift=.122*Math.sin(Math.PI*flight),ay=.106+lift;
    const leg=Math.hypot(ankle,hip-ay);
    const bend=Math.sqrt(Math.max(0,.441**2-leg*leg*.25))/leg;
    const kx=ankle*.5+(hip-ay)*bend,ky=(hip+ay)*.5+ankle*bend;
    segment(0,hip,kx,ky,.095*side,.096,trousers);
    segment(kx,ky,ankle,ay,.095*side,.077,trousers);
    oval(ankle+.058,.065+lift,.095*side,.148,.064,.077,0x352e2c,-lift);
    const carrying=bags&&i%2===0&&side===1;
    const swing=(carrying?-.048:-.15)*side*Math.cos(phase);
    const ex=swing-.036,ey=1.155+bob+.053*Math.abs(swing/.15);
    const hx=2*swing+.036,hy=ey-.226+.35*Math.abs(swing);
    segment(.023,1.414+bob,ex,ey,.21*side,.075,coat);
    segment(ex,ey,hx,hy,.21*side,.062,coat);
    oval(hx,hy-.056,.21*side,.049,.079,.046,skin);
    if(carrying){
     part.position.set(hx*scale,(hy-.267)*scale,.247*scale);
     part.scale.setScalar(scale);part.rotation.z=swing;part.updateMatrix();
     bags.setMatrixAt(i/2,place());
    }
   }
  }
  shadows.instanceMatrix.needsUpdate=true;
  if(bags)bags.instanceMatrix.needsUpdate=true;
  mesh.instanceMatrix.needsUpdate=true;painted=true;
 };
}
