import {litGround} from '../rendering/cityLight';
import * as T from 'three';
import type {person} from './residents';

type Actor = ReturnType<typeof person>;

// Four independent 12-joint rigs per draw. A small uniform palette avoids
// a bone texture and keeps the vertex uniform budget within WebGL2 limits.
function packet(geometry: T.BufferGeometry, atlas: T.Texture) {
 const joints = new Float32Array(4 * 12 * 16);
 const colors = new Float32Array(4 * 7 * 3);
 const material = new T.MeshStandardMaterial({map: atlas, vertexColors: true, roughness: 0.78, side: T.DoubleSide});
 material.onBeforeCompile = s => {
  s.uniforms.rigs = {value: joints};
  s.uniforms.outfits = {value: colors};
  s.vertexShader =
   'uniform mat4 rigs[48];uniform vec3 outfits[28];attribute vec4 skinIndex,skinWeight;attribute float part;\n' +
   s.vertexShader
    .replace('#include <color_vertex>', 'vColor=outfits[7*gl_InstanceID+int(part)];')
    .replace(
     '#include <beginnormal_vertex>',
     `#include <beginnormal_vertex>
    int rig=12*gl_InstanceID;
    mat4 bend=rigs[rig+int(skinIndex.x)]*skinWeight.x+rigs[rig+int(skinIndex.y)]*skinWeight.y;
    objectNormal=mat3(bend)*objectNormal;`
    )
    .replace('#include <begin_vertex>', 'vec3 transformed=(bend*vec4(position,1.)).xyz;');
 };
 litGround(material, 'person');
 const mesh = new T.InstancedMesh(geometry, material, 4);
 mesh.name = 'Distant residents';
 mesh.receiveShadow = true;
 mesh.frustumCulled = false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.count = 0;
 function add(actor: Actor) {
  const i = mesh.count++;
  actor.mesh.updateMatrix();
  mesh.setMatrixAt(i, actor.mesh.matrix);
  for (let j = 0; j < 12; j++) actor.pose[j].toArray(joints, (12 * i + j) * 16);
  colors.set(actor.palette, 21 * i);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.visible = true;
 }
 return {mesh, add};
}

export function crowdBatch(group: T.Group, atlas: T.Texture) {
 const pools = new Map<T.BufferGeometry, ReturnType<typeof packet>[]>();
 return {
  begin() {
   for (const packets of pools.values())
    for (const {mesh} of packets) {
     mesh.visible = false;
     mesh.count = 0;
    }
  },
  add(actor: Actor, level: number) {
   // Keep the original transform hierarchy active for bags and hand props.
   actor.mesh.layers.mask = level ? 0 : 1;
   if (!level) return;
   const geo = actor.model.levels[level].geometry;
   let packets = pools.get(geo);
   if (!packets) pools.set(geo, (packets = []));
   let draw = packets.find(p => p.mesh.count < 4);
   if (!draw) {
    draw = packet(geo, atlas);
    group.add(draw.mesh);
    packets.push(draw);
   }
   draw.add(actor);
  }
 };
}
