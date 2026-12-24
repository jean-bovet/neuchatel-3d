import * as T from 'three';
import {type Kit,glass} from '../places/shared/kit';

// Horizontal sections from sill to roof, with clipped corners for the lights.
type Section=[number,number,number,number,number];
function shell(k:Kit,rings:Section[],paint:number){
 const vertices:number[]=[];
 for(const [y,a,b,w,c] of rings){
  vertices.push(a,y,w-c,a+c,y,w,b-c,y,w,b,y,w-c,b,y,c-w,b-c,y,-w,a+c,y,-w,a,y,c-w);
 }
 const indices:number[]=[];
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
  const u=i*8+j,v=i*8+(j+1)%8;
  indices.push(u,v,u+8,v,v+8,u+8);
 }
 const last=vertices.length/3-8;
 for(let j=1;j<7;j++)indices.push(last,last+j,last+j+1,0,j+1,j);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setIndex(indices);
 const flat=geo.toNonIndexed();flat.computeVertexNormals();
 k.add(flat,[0,0,0],paint);
}

export function motorcar(k:Kit,paint:number,style:number,parked=false){
 const wheelRanges:[number,number][]=[];
 const trim=0x272b2c,silver=0xc5c7c6;
 const tail=[-1.54,-1.12,-1.43][style],h=[1.53,1.41,1.61][style];
 const rear=style===1?-1.73:-1.94;
 shell(k,[[.225,-2.01,1.96,.81,.17],[.414,-2.122,2.11,.876,.163],
  [.715,-2.095,2.087,.902,.165],[.811,-2.065,1.972,.892,.173],
  [.916,-2.01,1.089,.851,.131]],paint);
 shell(k,[[.917,rear,1.074,.843,.109],[h-.076,tail,.319,.693,.096]],glass);
 shell(k,[[h-.074,tail-.038,.343,.707,.096],[h,tail+.04,.238,.628,.131]],paint);
 for(const s of [-1,1]){
  k.bar([1.006,.916,s*.818],[.26,h-.047,s*.668],.048,paint);
  k.bar([rear+.05,.91,s*.823],[tail+.05,h-.047,s*.681],.084,paint);
  k.bar([-.36,.913,s*.84],[-.397,h-.047,s*.685],.049,trim);
  k.bar([rear+.09,.915,s*.85],[.968,.915,s*.85],.021,silver);
  k.box([.819,.945,s*.904],[.081,.046,.235],trim);
  k.box([.835,1.013,s*1.007],[.157,.109,.189],paint);
  k.box([.75,1.015,s*1.007],[.024,.081,.155],silver);
  k.box([0,.302,s*.858],[2.01,.09,.039],trim);
  for(const x of [-1.186,-.207])k.box([x,.788,s*.901],[.168,.034,.028],silver);
  for(const d of [-1,1]){
   const x=d*1.34;
   if(parked){
    for(const [radius,z,depth,tone] of [[.322,.85,.205,trim],[.18,.959,.018,silver]])
     k.add(new T.CylinderGeometry(radius,radius,depth,12).rotateX(Math.PI/2),[x,.322,z*s],tone);
    k.box([2.094*d,.701,s*.557],[.065,.125,.371],d>0?0xe6e2d5:0x982219);
    continue;
   }
   k.add(new T.CylinderGeometry(.343,.343,.042,18).rotateX(Math.PI/2),[x,.343,.897*s],trim);
   const start=k.solidVertexCount;
   for(const [r,z,w,color] of [[.322,.851,.226,0x191b1e],[.211,.967,.026,silver],[.163,.981,.014,trim],[.084,.995,.025,silver]])
    k.add(new T.CylinderGeometry(r,r,w,20).rotateX(Math.PI/2),[x,.322,z*s],color);
   for(let i=0;i<6;i++){
    const t=i*Math.PI/3;
    k.bar([x,.322,.992*s],[x+.185*Math.cos(t),.322+.185*Math.sin(t),.992*s],.025,silver,5);
   }
   wheelRanges.push([start,k.solidVertexCount]);
   k.box([2.094*d,.701,s*.557],[.065,.125,.371],d>0?0xfff7e3:0xb82216,d>0?'lamp':'solid');
  }
 }
 k.box([2.099,.479,0],[.065,.161,1.342],trim);
 k.box([2.101,.703,0],[.058,.148,.712],trim);
 k.box([2.14,.703,0],[.028,.076,.073],silver);
 for(const s of [-1,1])k.box([2.14*s,.515,0],[.034,.113,.405],0xf4f3ea);
 return wheelRanges;
}

// Wheels stay in the painted body draw. Only the two angle pairs change.
export function bindCarWheels(body:T.Group,ranges:[number,number][]){
 const mesh=body.getObjectByName('Auto solid') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 const mask=new Uint8Array(mesh.geometry.attributes.position.count);
 for(const [start,end] of ranges)mask.fill(1,start,end);
 mesh.geometry.setAttribute('wheel',new T.BufferAttribute(mask,1));
 const pose=new T.Vector4(1,0,1,0);
 body.userData.wheelPose=pose;
 const material=mesh.material,compile=material.onBeforeCompile;
 material.customProgramCacheKey=()=>'place-car-wheels';
 material.onBeforeCompile=(shader,renderer)=>{
  compile.call(material,shader,renderer);
  shader.uniforms.uAxles={value:pose};
  shader.vertexShader=`
   attribute float wheel;
   uniform vec4 uAxles;
   vec3 turnWheel(vec3 v) {
    v.xy=mat2(uAxles.x,-uAxles.y,uAxles.y,uAxles.x)*v.xy;
    if(position.x>0.)v.xz=mat2(uAxles.z,-uAxles.w,uAxles.w,uAxles.z)*v.xz;
    return v;
   }
  `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    if(wheel>.5)objectNormal=turnWheel(objectNormal);
   `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(wheel>.5){
     vec3 axle=vec3(sign(position.x)*1.34,.322,sign(position.z)*.851);
     transformed=axle+turnWheel(position-axle);
    }
   `);
 };
 return (distance:number,angle:number)=>{
  const spin=distance/.322;
  pose.set(Math.cos(spin),Math.sin(spin),Math.cos(angle),Math.sin(angle));
 };
}
