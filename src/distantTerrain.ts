import * as THREE from 'three';
import {trimTerrain} from './terrainRange';
import type {Geography} from './geography';
import type {CameraGround} from './cameraGround';
import {cityPhoto} from './centreImagery';
import {buildRegionalMesh,type RegionalMesh} from './regionalMesh';

async function prepareRegional(near:Geography){
 // Only the outer grid and lake perimeter participate in the seam.
 // All finer insets are inside the cutout and are never indexed.
 const data:Geography={terrain:near.terrain,water:near.water,roads:[],origin:near.origin};
 let worker:Worker|undefined;
 try{
  worker=new Worker(new URL('./terrainWorker.ts',import.meta.url),{type:'module'});
  const task=worker;
  return await new Promise<RegionalMesh>((resolve,reject)=>{
   task.onmessage=({data})=>{
    if(data.error){reject(new Error(data.error));return;}
    performance.mark('terrain-worker-ready',{detail:{transfer:data.transfer}});
    resolve(data.mesh);
   };
   task.onerror=e=>{e.preventDefault();reject(new Error(e.message));};
   task.onmessageerror=()=>reject(new Error('Unable to transfer terrain buffers'));
   task.postMessage(data);
  });
 }catch(error){
  console.warn('Preparing regional terrain on the main thread',error);
  return buildRegionalMesh(data);
 }finally{worker?.terminate();}
}

export async function createDistantTerrain(near:Geography,ground:CameraGround){
 const meshData=await prepareRegional(near);
 ground.add(meshData.grid,meshData.position);
 const {minX:x0,minZ:z0,width,depth}=near.terrain,x1=x0+width,z1=z0+depth;
 const aerial=cityPhoto('/data/regional-orthophoto.jpg');
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,fog:true});
 material.onBeforeCompile=shader=>{
  shader.uniforms.uRegionalAerial={value:aerial};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float aRegionalHeight;varying float vRegionalHeight;varying vec3 vRegionalPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRegionalPosition=position;vRegionalHeight=aRegionalHeight;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRegionalAerial;varying float vRegionalHeight;varying vec3 vRegionalPosition;').replace('#include <color_fragment>',`#include <color_fragment>
 vec2 regionalUV=vec2((vRegionalPosition.x+11200.)/20000.,1.-(vRegionalPosition.z+10500.)/20000.);
 float aerialWeight=smoothstep(0.,.025,regionalUV.x)*smoothstep(0.,.025,regionalUV.y)*smoothstep(0.,.025,1.-regionalUV.x)*smoothstep(0.,.025,1.-regionalUV.y);
 vec3 photograph=texture2D(uRegionalAerial,clamp(regionalUV,.001,.999)).rgb;
 aerialWeight*=1.-step(2.88,photograph.r+photograph.g+photograph.b);
 diffuseColor.rgb=mix(diffuseColor.rgb,photograph,aerialWeight);
 `).replace('#include <fog_fragment>',`#ifdef USE_FOG
 float regionalDistance=length(cameraPosition-vRegionalPosition);
 float nearFog=1.-exp(-pow(fogDensity*min(regionalDistance,5000.),2.));
 float farFog=1.-exp(-max(0.,regionalDistance-5000.)*.000014*clamp(fogDensity/.00013,.4,4.));
 // Let ridges emerge above the denser lake air without sharpening the
 // distant horizon. Keep the city join at full density.
 float ridge=smoothstep(1600.,4100.,regionalDistance)*smoothstep(530.,1160.,vRegionalHeight);
 float heightClearance=exp(-max(0.,vRegionalHeight-600.)/5500.)*(1.-.28*ridge);
 float haze=(nearFog+(1.-nearFog)*farFog)*heightClearance;
 vec3 ridgeAir=fogColor*mix(vec3(1.),vec3(.74,.87,1.04),ridge);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,ridgeAir,clamp(haze,0.,.97));
 #endif`);
 };
 const shared={
  position:new THREE.BufferAttribute(meshData.position,3),
  normal:new THREE.BufferAttribute(meshData.normal,3,true),
  color:new THREE.BufferAttribute(meshData.color,3,meshData.color instanceof Uint16Array),
  aRegionalHeight:new THREE.BufferAttribute(meshData.altitude,1)
 };
 const group=new THREE.Group();group.name='Measured regional terrain';
 const point=new THREE.Vector3();
 for(const index of meshData.chunks){
  if(!index.length)continue;
  const chunk=new THREE.BufferGeometry(),box=new THREE.Box3();
  for(const [name,attribute] of Object.entries(shared))chunk.setAttribute(name,attribute);
  chunk.setIndex(new THREE.BufferAttribute(index,1));
  for(let i=0;i<index.length;i++)box.expandByPoint(point.fromBufferAttribute(shared.position,index[i]));
  chunk.boundingBox=box;chunk.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(chunk,material);
  trimTerrain(mesh);
  group.add(mesh);
 }
 group.userData.source='swissALTIRegio LV95 / LN02';
 group.userData.curvatureTransition=[45000,75000];group.userData.nearHole=[x0,x1,z0,z1];
 return group;
}
