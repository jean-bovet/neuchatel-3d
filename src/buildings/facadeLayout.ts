import type {BufferAttribute} from 'three';
import type {BuildingRecord} from './buildingTypes';
import type {CameraGround} from '../ground/cameraGround';
import {sampleHeight, type Geography} from '../data/geography';

interface Plane {
 x: number;
 z: number;
 dx: number;
 dz: number;
 lo: number;
 hi: number;
 top: number;
 indices: number[];
}

// Each wall is a triangle soup. Group touching, coplanar spans before fitting
// whole window bays, otherwise the phase restarts on every roof triangle.
export const central = (x: number, z: number) => Math.abs(x - 10) < 1000 && Math.abs(z + 190) < 800;
export function facadeLayout(
 g: Geography,
 drawn: CameraGround,
 buildings: BuildingRecord[],
 p: BufferAttribute,
 seed: Float32Array
) {
 const uv = new Float32Array(p.count * 2);
 const bounds = new Float32Array(p.count * 2);
 for (const building of buildings) {
  const {firstVertex, vertexCount} = building.meshes.walls;
  const planes: Plane[] = [];
  for (let i = firstVertex; i < firstVertex + vertexCount; i += 3) {
   if (seed[i] < 0) continue;
   let a = i,
    b = i,
    length = 0;
   for (let j = i; j < i + 3; j++) {
    const k = j === i + 2 ? i : j + 1;
    const d = Math.hypot(p.getX(j) - p.getX(k), p.getZ(j) - p.getZ(k));
    if (d > length) {
     length = d;
     a = j;
     b = k;
    }
   }
   if (length < 0.03) continue;
   const x = p.getX(a),
    z = p.getZ(a),
    dx = (p.getX(b) - x) / length,
    dz = (p.getZ(b) - z) / length;
   let face: Plane | undefined;
   for (const f of planes) {
    if (Math.abs(dx * f.dz - dz * f.dx) > 0.012 || Math.abs((x - f.x) * f.dz - (z - f.z) * f.dx) > 0.06) continue;
    const u = (x - f.x) * f.dx + (z - f.z) * f.dz,
     v = u + length * (dx * f.dx + dz * f.dz);
    if (Math.min(u, v) > f.hi + 0.06 || Math.max(u, v) < f.lo - 0.06) continue;
    f.lo = Math.min(f.lo, u, v);
    f.hi = Math.max(f.hi, u, v);
    face = f;
    break;
   }
   if (!face) {
    face = {x, z, dx, dz, lo: 0, hi: length, top: -Infinity, indices: []};
    planes.push(face);
   }
   face.indices.push(i, i + 1, i + 2);
   face.top = Math.max(face.top, p.getY(i), p.getY(i + 1), p.getY(i + 2));
  }
  for (const f of planes) {
   const width = f.hi - f.lo;
   if (width < 2.25) continue;
   const mid = (f.hi + f.lo) / 2;
   const x = f.x + mid * f.dx,
    z = f.z + mid * f.dz;
   // Levelled streets outside the centre have their own finer ground.
   const ground = Math.max(building.bounds[1], central(x, z) ? sampleHeight(g, x, z, true) : drawn.height(x, z));
   // Reserve a narrow strip below the measured eave for the cornice.
   const span = f.top - ground - 0.44;
   if (span < 2.8) continue;
   const bays = Math.max(1, Math.round(width / (2.96 + 0.54 * seed[f.indices[0]])));
   const floors = Math.max(1, Math.round(span / (3.34 + 0.28 * seed[f.indices[0]])));
   for (const i of f.indices) {
    uv[2 * i] = (((p.getX(i) - f.x) * f.dx + (p.getZ(i) - f.z) * f.dz - f.lo) * bays) / width;
    uv[2 * i + 1] = ((p.getY(i) - ground) * floors) / span;
    bounds[2 * i] = bays;
    bounds[2 * i + 1] = floors;
   }
  }
 }
 return {uv, bounds};
}
