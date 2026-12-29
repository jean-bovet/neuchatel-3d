import * as THREE from 'three';
import {trimTerrain} from './terrainRange';
import type {Geography} from '../data/geography';
import type {CameraGround} from './cameraGround';
import {cityPhoto} from './centreImagery';
import {buildRegionalMesh, type RegionalMesh} from './regionalMesh';

async function prepareRegional(near: Geography) {
 // Only the outer grid and lake perimeter participate in the seam.
 // All finer insets are inside the cutout and are never indexed.
 const data: Geography = {terrain: near.terrain, water: near.water, roads: [], origin: near.origin};
 let worker: Worker | undefined;
 try {
  worker = new Worker(new URL('./terrainWorker.ts', import.meta.url), {type: 'module'});
  const task = worker;
  return await new Promise<RegionalMesh>((resolve, reject) => {
   task.onmessage = ({data}) => {
    if (data.error) {
     reject(new Error(data.error));
     return;
    }
    performance.mark('terrain-worker-ready', {detail: {transfer: data.transfer}});
    resolve(data.mesh);
   };
   task.onerror = e => {
    e.preventDefault();
    reject(new Error(e.message));
   };
   task.onmessageerror = () => reject(new Error('Unable to transfer terrain buffers'));
   task.postMessage(data);
  });
 } catch (error) {
  console.warn('Preparing regional terrain on the main thread', error);
  return buildRegionalMesh(data);
 } finally {
  worker?.terminate();
 }
}

// Strength of the haze beyond 5 km, set with the daylight and the weather.
export const regionalAir = {value: 1};
const tint = (hex: number) => `vec3(${new THREE.Color(hex).toArray()})`;
export async function createDistantTerrain(near: Geography, ground: CameraGround) {
 const meshData = await prepareRegional(near);
 ground.add(meshData.grid, meshData.position);
 ground.add(meshData.strip.grid, meshData.strip.xyz, false, true);
 const {minX: x0, minZ: z0, width, depth} = near.terrain,
  x1 = x0 + width,
  z1 = z0 + depth;
 const aerial = cityPhoto('/data/regional-orthophoto.jpg');
 const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, fog: true});
 // The far lake bed lies 0.7 m under the surface, less than the depth buffer
 // resolves beyond about 3 km. Keep it behind the water in clear air.
 material.polygonOffset = true;
 material.polygonOffsetFactor = 2;
 material.polygonOffsetUnits = 8;
 material.onBeforeCompile = shader => {
  shader.uniforms.uRegionalAerial = {value: aerial};
  shader.uniforms.uRegionalAir = regionalAir;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nvarying float vRegionalHeight;varying vec3 vRegionalPosition;')
   .replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
 vRegionalPosition=position;
 // Altitude without the curvature that regionalMesh.ts takes off.
 float far=length(position.xz),high=position.y+429.+far*far/12742000.*smoothstep(45000.,75000.,far);
 vRegionalHeight=high;
 vec3 land=${tint(0x58694e)};
 if(high<900.)land=mix(${tint(0x8a916d)},land,.35+.2*sin(position.x*.0003)*cos(position.z*.0004));
 vColor.rgb=mix(mix(land,${tint(0x85867d)},smoothstep(1650.,2550.,high)),${tint(0xd0d4ce)},smoothstep(2550.,3400.,high));`
   );
  shader.fragmentShader = shader.fragmentShader
   .replace(
    '#include <common>',
    '#include <common>\nuniform sampler2D uRegionalAerial;uniform float uRegionalAir;varying float vRegionalHeight;varying vec3 vRegionalPosition;'
   )
   .replace(
    '#include <color_fragment>',
    `#include <color_fragment>
 vec2 regionalUV=vec2((vRegionalPosition.x+11200.)/20000.,1.-(vRegionalPosition.z+10500.)/20000.);
 float aerialWeight=smoothstep(0.,.025,regionalUV.x)*smoothstep(0.,.025,regionalUV.y)*smoothstep(0.,.025,1.-regionalUV.x)*smoothstep(0.,.025,1.-regionalUV.y);
 vec3 photograph=texture2D(uRegionalAerial,clamp(regionalUV,.001,.999)).rgb;
 aerialWeight*=1.-step(2.88,photograph.r+photograph.g+photograph.b);
 diffuseColor.rgb=mix(diffuseColor.rgb,photograph,aerialWeight);
 `
   )
   .replace(
    '#include <fog_fragment>',
    `#ifdef USE_FOG
 float regionalDistance=length(cameraPosition-vRegionalPosition);
 // The same air as the city's haze (rendering/haze.ts), so the join does not show.
 vec3 nearFog=1.-exp(-pow(fogDensity*min(regionalDistance,5000.)*hazeAir(),2.)*hazeFade);
 float farFog=1.-exp(-max(0.,regionalDistance-5000.)*.000014*uRegionalAir);
 // Let ridges emerge above the denser lake air without sharpening the
 // distant horizon. Keep the city join at full density.
 float ridge=smoothstep(1600.,4100.,regionalDistance)*smoothstep(530.,1160.,vRegionalHeight);
 float heightClearance=exp(-max(0.,vRegionalHeight-600.)/5500.)*(1.-.28*ridge);
 vec3 haze=(nearFog+(1.-nearFog)*farFog)*heightClearance;
 vec3 ridgeAir=fogColor*mix(vec3(1.),vec3(.74,.87,1.04),ridge);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,ridgeAir,clamp(haze,0.,.97));
 #endif`
   );
 };
 const group = new THREE.Group();
 group.name = 'Measured regional terrain';
 for (const {index, attributes} of meshData.chunks) {
  if (!index.length) continue;
  const chunk = new THREE.BufferGeometry();
  for (const [name, array] of attributes)
   chunk.setAttribute(name, new THREE.BufferAttribute(array, 3, name === 'normal'));
  chunk.setIndex(new THREE.BufferAttribute(index, 1));
  chunk.computeBoundingSphere();
  const mesh = new THREE.Mesh(chunk, material);
  trimTerrain(mesh);
  group.add(mesh);
 }
 group.userData.source = 'swissALTIRegio LV95 / LN02';
 group.userData.curvatureTransition = [45000, 75000];
 group.userData.nearHole = [x0, x1, z0, z1];
 return group;
}
