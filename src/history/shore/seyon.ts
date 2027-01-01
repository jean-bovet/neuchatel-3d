import * as THREE from 'three';
import {firstYear} from '../era.ts';

// Rue du Seyon (OSM 758400646), downstream to Place Pury. Scene metres
// x, z, inferred surface above lake, optional crossing width and dz/dx.
// See docs/history-seyon.md and docs/history-1776-streets.md. The earlier
// Pont-Neuf stands in for the predecessor of the 1799 reconstruction.
const reach = [
 [-49, -315, 9.88],
 [-39, -298, 9.42],
 [-26, -271, 8.89],
 [-13, -241, 8.08],
 [-4, -211, 7.55, 5, -0.44],
 [22.4, -148.65, 6.8, 10, -0.28],
 [30, -115, 6.45],
 [36, -88, 6.15, 9, 0.07],
 [38, -71, 6.05],
 [43, -39, 5.85],
 [48.36, 0.14, 5.64, 6, 0.32],
 [56, 50, 5.64, 8, 0.1],
 // Inferred outlet from the last crossing to the notch in the reconstructed bank.
 [56, 60, 5.55]
];

export function createSeyon() {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // Extrude an open section along each segment, shading the water
 // under the two coping stones. Duplicate the corners for flat normals.
 function strip(a: number[], b: number[], profile: number[][], crossing?: number[]) {
  for (let i = 1; i < profile.length; i++) {
   const n = positions.length / 3;
   for (const [dx, dy, tint] of [profile[i - 1], profile[i]]) {
    for (const [x, z, y] of [a, b]) {
     if (crossing) {
      const [cx, cz, level, , slope] = crossing;
      positions.push(cx + z, level + y + dy, cz + z * slope - dx);
     } else positions.push(x + dx, y + dy, z);
     colors.push(...new THREE.Color(tint).toArray());
    }
   }
   indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
 }
 const stone = 0xc6ad89,
  shade = 0x796654,
  edge = 0x224849,
  blue = 0x37747a;
 const section = [
  [-5, -1, shade],
  [-5, 0.36, stone],
  [-4.3, 0.36, stone],
  [-4.3, 0, edge],
  [-3.1, 0, blue],
  [3.1, 0, blue],
  [4.3, 0, edge],
  [4.3, 0.36, stone],
  [5, 0.36, stone],
  [5, -1, shade]
 ];
 for (let i = 0; i < reach.length; i++) {
  const point = reach[i];
  if (i) strip(reach[i - 1], point, section);
  const width = point[3];
  if (!width) continue;
  const half = width / 2;
  // Cross the channel along the approach streets. Rotate the section
  // through a quarter turn and shear the deck to match the junction.
  const deck = [
   [-half, 0.1, shade],
   [-half, 1, stone],
   [-half + 0.45, 1, stone],
   [-half + 0.45, 0.46, shade],
   [half - 0.45, 0.46, shade],
   [half - 0.45, 1, stone],
   [half, 1, stone],
   [half, 0.1, shade]
  ];
  strip([0, -5, 0], [0, 5, 0], deck, point);
  const ramp = deck.map(([x, h, tint]) => [x, h === 0.1 ? -0.8 : h, tint]);
  strip([0, -11, -1.25], [0, -5, 0], ramp, point);
  strip([0, 5, 0], [0, 11, -1.25], ramp, point);
 }
 // Carry only the water down the bank into the lake, without projecting quay walls.
 strip(reach[reach.length - 1], [56, 67, -0.35], section.slice(3, 7));
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({vertexColors: true}));
 mesh.receiveShadow = true;
 mesh.visible = false;
 return {
  mesh,
  update(year: number) {
   mesh.visible = year >= firstYear && year < 1843;
  }
 };
}
