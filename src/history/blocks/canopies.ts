import * as THREE from 'three';
import type {BuildingRecord} from '../../buildings/buildingTypes';
import type {Sample, Span} from './timing.ts';

// Street furniture is hidden in history. Give the remaining open roofs
// simple uprights where the main survey doesn't already supply posts.
export function canopies(records: BuildingRecord[], spans: Span[], positions: THREE.BufferAttribute, height: Sample) {
 const ids = new Set(records.map(b => b.id));
 const xyz: number[] = [],
  times: number[] = [];
 records.forEach(({id, meshes, bounds: [west, , north, east, , south]}, i) => {
  if (meshes.walls.vertexCount || ids.has(id + '-posts') || spans[i][1] > 2023) return;
  const {firstVertex, vertexCount} = meshes.roofs;
  const feet: number[][] = [];
  for (const x of [west, east])
   for (const z of [north, south]) {
    let best = Infinity,
     corner = firstVertex;
    for (let j = firstVertex; j < firstVertex + vertexCount; j++) {
     const distance = Math.hypot(positions.getX(j) - x, positions.getZ(j) - z);
     if (distance < best) {
      best = distance;
      corner = j;
     }
    }
    const a = positions.getX(corner),
     b = positions.getZ(corner),
     top = positions.getY(corner);
    if (feet.some(([u, v]) => Math.hypot(u - a, v - b) < 1)) continue;
    const ground = height(a, b);
    if (top <= ground) continue;
    feet.push([a, b, ground, top]);
    spans[i][0] = Math.min(spans[i][0], ground);
   }
  for (const [x, z, ground, top] of feet) {
   const offsets = [
    [-0.1, -0.1],
    [0.1, -0.1],
    [0.1, 0.1],
    [-0.1, 0.1]
   ];
   for (let j = 0; j < 4; j++) {
    const [u, v] = offsets[j],
     [a, b] = offsets[(j + 1) % 4];
    const p = [x + u, top, z + v],
     q = [x + a, top, z + b],
     r = [x + a, ground - 1, z + b],
     s = [x + u, ground - 1, z + v];
    xyz.push(...p, ...q, ...r, ...p, ...r, ...s);
    for (let k = 0; k < 6; k++) times.push(...spans[i]);
   }
  }
 });
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
 geometry.setAttribute('timeline', new THREE.Float32BufferAttribute(times, 3));
 geometry.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(xyz.length).fill(60), 3, true));
 return geometry;
}
