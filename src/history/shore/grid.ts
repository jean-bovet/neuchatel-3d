import * as THREE from 'three';
import type {TerrainGrid} from '../../data/geography';

// Keep the regional mesh's exact 20 m edge. Inside it, share vertices
// and stitch a coarse face to every stop of a finer neighbour.
export function grid(
 t: TerrainGrid,
 divisions: (x: number, z: number) => number,
 vertex: (x: number, z: number) => number
) {
 const w = t.columns - 1,
  h = t.rows - 1,
  cells = new Uint8Array(w * h);
 for (let j = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
   cells[j * w + i] =
    i === 0 || j === 0 || i === w - 1 || j === h - 1 ? 1 : divisions(t.minX + i * 20 + 10, t.minZ + j * 20 + 10);
  }
 const triangles: number[] = [],
  seen = new Map<number, number>();
 function index(x: number, z: number) {
  const key = x + z * 65536;
  let n = seen.get(key);
  if (n === undefined) {
   n = vertex(x, z);
   seen.set(key, n);
  }
  return n;
 }
 for (let j = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
   const k = j * w + i,
    n = cells[k],
    s = 20 / n;
   for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
     const x = t.minX + i * 20 + a * s,
      z = t.minZ + j * 20 + b * s;
     const left = a === 0 && i ? cells[k - 1] : 0,
      right = a === n - 1 && i < w - 1 ? cells[k + 1] : 0,
      north = b === 0 ? cells[k - w] : 0,
      south = b === n - 1 ? cells[k + w] : 0;
     if (!(left > n || right > n || north > n || south > n)) {
      const p = index(x, z),
       q = index(x, z + s),
       r = index(x + s, z + s),
       u = index(x + s, z);
      triangles.push(p, q, u, u, q, r);
      continue;
     }
     const centre = index(x + s / 2, z + s / 2);
     function side(x: number, z: number, dx: number, dz: number, other: number) {
      const steps = other > n ? other / n : 1;
      let prev = index(x, z);
      for (let l = 1; l <= steps; l++) {
       const next = index(x + (dx * l) / steps, z + (dz * l) / steps);
       triangles.push(centre, prev, next);
       prev = next;
      }
     }
     side(x, z, 0, s, left);
     side(x, z + s, s, 0, south);
     side(x + s, z + s, 0, -s, right);
     side(x + s, z, -s, 0, north);
    }
  }
 const geometry = new THREE.BufferGeometry();
 geometry.setIndex(triangles);
 return geometry;
}
