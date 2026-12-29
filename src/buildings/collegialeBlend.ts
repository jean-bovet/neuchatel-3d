import * as T from 'three';
import {landmarkMaterial} from './landmarkMaterials';

// The supplied M28/M29 source geometry: two shaped octagonal bell spires,
// carved parapets, small turret domes, fitted vent reveals and lead flashing.
// Millimetre coordinates, indexed triangles; no raw Blend data or textures.
let buffer: ArrayBuffer | undefined;
export async function loadCollegialeBlend() {
 // Decoration only: without it the surveyed church keeps its measured caps.
 try {
  const response = await fetch(new URL('./collegiale-blend.mesh.bin', import.meta.url));
  if (!response.ok) throw Error('HTTP ' + response.status);
  buffer = await response.arrayBuffer();
 } catch (error) {
  console.warn('Collégiale tower details unavailable', error);
 }
}
export function blendChurch(roof: T.BufferGeometry, night: {value: number}) {
 const group = new T.Group();
 group.name = 'Collégiale original Blender tower details';
 if (!buffer) return group;
 const pos = roof.attributes.position,
  index = roof.index!;
 const kept: number[] = [];
 const centers = [
   [-153.606, -175.858],
   [-159.271, -186.539]
  ],
  turrets = [
   [-186.666, -160.585],
   [-190.305, -167.502]
  ];
 // Remove just the old overlapping survey cap triangles; the rest of the
 // measured church (including its base, main roofs and walls) is unchanged.
 for (let i = 0; i < index.count; i += 3) {
  const v = [index.getX(i), index.getX(i + 1), index.getX(i + 2)],
   minY = Math.min(...v.map(j => pos.getY(j)));
  const within = (points: number[][], radius: number) =>
   points.some(([x, z]) => v.every(j => Math.hypot(pos.getX(j) - x, pos.getZ(j) - z) < radius));
  if ((minY > 67.8 && within(centers, 4.0)) || (minY > 60.15 && within(turrets, 1.65))) continue;
  kept.push(...v);
 }
 roof.setIndex(kept);
 const view = new DataView(buffer);
 let offset = 0;
 for (const kind of ['stone', 'metal', 'recess']) {
  const count = view.getUint32(offset, true),
   len = view.getUint32(offset + 4, true);
  offset += 8;
  const vertices = new Float32Array(count * 3),
   indices = new Uint16Array(len);
  for (let i = 0; i < count; i++) {
   const x = view.getInt16(offset, true) * 0.001,
    y = view.getInt16(offset + 2, true) * 0.001,
    z = view.getInt16(offset + 4, true) * 0.001 + 35;
   offset += 6;
   // Towers registered to surveyed centres and actual spire height. The two
   // little turret caps are lowered to sit on their surveyed stone drums.
   const small = x < -10,
    tall = x > 9 && z > 34.12;
   vertices.set([x - 173.284, z + 35 + (small ? -1.7 : tall ? (z - 34.12) * 0.128 : 0), -y - 181.076], i * 3);
  }
  for (let i = 0; i < len; i++, offset += 2) indices[i] = view.getUint16(offset, true);
  const geo = new T.BufferGeometry()
   .setAttribute('position', new T.BufferAttribute(vertices, 3))
   .setIndex(new T.BufferAttribute(indices, 1))
   .toNonIndexed();
  geo.computeVertexNormals();
  const mat =
   kind === 'stone'
    ? landmarkMaterial('collegiale', false, night)
    : new T.MeshStandardMaterial({color: kind === 'metal' ? 0x45443b : 0x292c29, roughness: 0.82, side: T.DoubleSide});
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Collégiale source ' + kind;
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
 }
 return group;
}
