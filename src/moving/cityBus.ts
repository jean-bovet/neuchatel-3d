import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Kit,glass} from '../places/shared/kit';
import type {Geography} from '../data/geography';

function display(label:string){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=80;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#111819';ctx.fillRect(0,0,512,80);
 ctx.fillStyle='#ffbe42';ctx.textAlign='center';ctx.font='bold 64px sans-serif';
 ctx.fillText(label,256,62,495);
 ctx.fillStyle='#272526';
 for(let i=0;i<80;i+=5)ctx.fillRect(0,i,512,1);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const front=new T.PlaneGeometry(2.12,.33);
 const side=front.clone().scale(.65,.65,.65).translate(2.99,2.6,1.243);
 front.rotateY(Math.PI/2).translate(5.522,2.69,0);
 return new T.Mesh(mergeGeometries([front,side]),new T.MeshBasicMaterial({map}));
}

// Local +x forward, with the kerb on the right. The axles span six metres.
export function cityBus(g:Geography,night:{value:number},label:string,stops=false){
 const k=new Kit(g),cream=0xeee5c4,trim=0x172023,lime=0x88b933,silver=0xaaaead;
 k.box([0,.68,0],[10.94,.75,1.66],trim);
 k.box([0,1.98,0],[10.99,1.94,2.43],trim);
 k.box([0,2.98,0],[11,.16,2.46],cream);
 k.box([-.7,3.15,0],[4.3,.24,1.85],silver);
 for(let i=0;i<17;i++)k.box([-2.58+i*.21,3.276,0],[.08,.016,1.51],trim);
 k.box([3,3.12,0],[1.35,.13,1.22],cream);
 for(const s of [-1,1]){
  for(const [a,b] of [[-5.5,-3.62],[-2.38,2.38],[3.62,5.5]]){
   const x=(a+b)/2;
   k.box([x,.64,s*1.04],[b-a,.82,.38],cream);
   k.box([x,.74,s*1.236],[b-a,.25,.017],lime);
   k.box([x,.31,s*1.236],[b-a,.055,.018],trim);
  }
  for(const x of [-3,3]){
   for(let i=0;i<14;i++){
    const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
    k.bar([x+.577*Math.cos(a),.47+.577*Math.sin(a),1.215*s],
          [x+.577*Math.cos(b),.47+.577*Math.sin(b),1.215*s],.052,trim);
   }
  }
  k.box([0,1.11,s*1.221],[10.99,.19,.04],cream);
  k.box([0,2.83,s*1.222],[10.99,.09,.045],lime);
  const bays=[-5.47,-3.78,-2.1,-.69,.69,2.25,3.86,5.46];
  for(let i=1;i<bays.length;i++){
   if(s>0&&(i===4||i===7))continue;
   const x=(bays[i]+bays[i-1])/2,w=bays[i]-bays[i-1]-.095;
   k.box([x,1.84,s*1.217],[w,1.14,.025],glass);
   k.box([x,2.61,s*1.217],[w,.32,.025],glass);
  }
  for(let i=0;i<7;i++)k.box([-5.19,.47+i*.07,s*1.252],[.51,.025,.02],trim);
  for(const x of [-5.32,-2.15,2.15,5.32])k.box([x,.42,1.254*s],[.105,.056,.022],0xe69028);
  k.bar([5.27,2.74,s*1.22],[5.75,2.71,s*1.54],.04,trim);
  k.box([5.76,2.44,s*1.54],[.135,.59,.23],trim);
  k.box([5.69,2.44,s*1.54],[.012,.51,.19],silver);
  k.box([s*5.46,.68,0],[.104,.89,2.43],cream);
  k.box([s*5.51,.78,0],[.023,.21,2.44],lime);
  k.box([s*5.51,.34,0],[.033,.14,2.42],trim);
  k.box([s*5.534,.5,0],[.02,.13,.54],0xfff7d9);
  k.box([s*5.5,1.84,0],[.027,1.26,2.24],glass);
  k.box([5.533,.68,.89*s],[.038,.32,.49],trim);
  k.box([5.56,.7,.89*s],[.03,.125,.37],0xffefc3,'lamp');
  k.box([-5.545,.75,.98*s],[.05,.53,.19],0xa32218);
  k.bar([5.526,1.23,.84*s],[5.526,1.49,.42*s],.021,trim);
  k.bar([5.534,1.47,.83*s],[5.534,1.51,.06*s],.022,trim);
 }
 for(const x of [0,4.66]){
  k.box([x,1.51,1.244],[1.41,2.54,.017],0x344243);
  k.box([x,1.83,1.255],[1.04,.78,.012],0x516465);
  k.box([x,1.1,1.256],[.69,.52,.011],0x274456);
  k.box([x,1.35,1.262],[.65,.042,.01],0xa0adb0);
  k.box([x,2.62,1.257],[.87,.037,.019],0xfff4d2,'lamp');
  for(const s of [-1,1]){
   k.bar([x+s*.55,.42,1.259],[x+s*.55,2.63,1.259],.023,0xebba37);
   k.box([x+s*.53,1.4,1.262],[.113,.196,.025],0x49607b);
  }
  k.box([x,.4,1.256],[1.36,.11,.03],silver);
  k.box([x,.35,1.26],[1.36,.054,.032],0xf2ac22);
 }
 // Bake fixed doors into the body. On the stopping service, batch the four
 // leaves by finish and update only their positions while the doors move.
 const panel=stops?new Kit(g):k;
 for(const x of [0,4.66])for(const s of [-1,1]){
  const width=x?.74:.665;
  panel.at([x+s*(width/2+.013),0,1.307],0,()=>{
   panel.box([0,1.52,0],[width,2.56,.058],trim);
   panel.box([0,1.63,.035],[width-.11,2.09,.023],glass);
   panel.box([0,1.22,.058],[width,.052,.025],silver);
   panel.box([-s*(width/2-.055),1.24,.059],[.027,.55,.025],0xdba536);
   panel.box([0,.31,.036],[width-.04,.045,.024],0xf9b935);
  });
 }
 const body=k.build('Bus',night);
 body.add(display(label));
 const doors=stops?panel.build('Doors',night):undefined;
 if(doors)body.add(doors);
 const buffers=doors?.children.map(child=>{
  const geometry=(child as T.Mesh).geometry;
  geometry.boundingSphere=new T.Sphere(new T.Vector3(2.5,1.5,1.4),3.7);
  const p=geometry.attributes.position as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  return {p,closed:p.clone()};
 });
 let opened=0;
 const tire=new Kit(g);
 const disk=(r:number,z:number,d:number,c:number,x=0,y=0)=>tire.add(
  new T.CylinderGeometry(r,r,d,r<.05?7:24).rotateX(Math.PI/2),[x,y,z],c);
 disk(.478,0,.296,0x1d2022);
 for(const s of [-1,1]){
  disk(.305,.151*s,.018,silver);disk(.154,.17*s,.035,0x4b5152);
  for(let i=0;i<8;i++)disk(.044,.164*s,.015,trim,.219*Math.cos(i*Math.PI/4),.219*Math.sin(i*Math.PI/4));
 }
 const mesh=tire.build('Wheel',night).children[0] as T.Mesh;
 const wheels=new T.InstancedMesh(mesh.geometry,mesh.material,4);
 wheels.name='Bus wheels';wheels.receiveShadow=true;
 wheels.boundingSphere=new T.Sphere(new T.Vector3(),4.1);body.add(wheels);
 const hub=new T.Object3D();
 const shade=new T.Mesh(new T.PlaneGeometry(10.96,2.52).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0x10131a,transparent:true,opacity:.38,depthWrite:false}));
 shade.position.y=.076;body.add(shade);
 body.traverse(o=>o.castShadow=false);
 return {body,open(f:number){
  if(!buffers||f===opened)return;
  opened=f;
  const slide=T.MathUtils.smoothstep(f,.2,1),lift=T.MathUtils.smoothstep(f,0,.24);
  for(const {p,closed} of buffers){
   // Each leaf has the same vertex count within a finish, in construction order.
   for(let i=0;i<p.count;i++){
    const leaf=Math.floor(4*i/p.count);
    p.setX(i,closed.getX(i)+[-.65,.65,-.73,-1.49][leaf]*slide);
    p.setZ(i,closed.getZ(i)+(leaf===3?.231:.112)*lift);
   }
   p.needsUpdate=true;
  }
 },roll(distance:number,steer:number){
  let index=0;
  for(const x of [-3,3])for(const z of [-1.065,1.065]){
   hub.position.set(x,.478,z);hub.rotation.set(0,x>0?steer:0,-distance/.478,'YXZ');
   hub.updateMatrix();wheels.setMatrixAt(index++,hub.matrix);
  }
  wheels.instanceMatrix.needsUpdate=true;
 }};
}
