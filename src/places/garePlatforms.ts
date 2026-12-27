import * as T from 'three';
import {Kit, iron, cream, glass} from './shared/kit';
import {blocked, deckParts, roofBays} from '../roads/stationPass';

export const halfGauge = 0.7175,
 railTop = 50.436;
const steel = 0x686c68,
 blue = 0x183971;

// Suspended enamel boards, with raised numerals facing along the platform.
function board(k: Kit, x: number, z: number, n: number, y: number) {
 for (const d of [-0.29, 0.29]) k.box([x, y - 0.25, z + d], [0.045, 0.5, 0.045], steel);
 k.box([x, y - 0.73, z], [0.16, 0.76, 0.83], blue);
 for (const s of [-1, 1])
  k.at([x + s * 0.084, y - 0.73, z], (s * Math.PI) / 2, () => {
   for (const i of n === 4 ? [0] : [-1, 0, 1]) k.box([0, i * 0.25, 0], [0.37, 0.058, 0.02], cream, 'lamp');
   for (const i of [-1, 1]) {
    if (n === 4 || i === (n === 2 ? 1 : -1)) k.box([0.16, i * 0.125, 0], [0.057, 0.25, 0.02], cream, 'lamp');
    if (n === 6 || i === (n === 2 ? -1 : 1)) k.box([-0.16, i * 0.125, 0], [0.057, 0.25, 0.02], cream, 'lamp');
   }
  });
}

export function platforms(k: Kit) {
 // Survey roof limits and valley heights in the straight track frame.
 for (const [z, x, length, start, end, h, span, n] of [
  [-16.4, 0, 202, -69.74, 81.77, 54.27, 3.73, 2],
  [-31.04, 0, 202, -70.11, 82.11, 54.27, 3.72, 4],
  [-45.32, 13, 174, -23.86, 82.09, 54.52, 3.02, 6]
 ]) {
  // Side strips and a centre strip that opens over the subway stairs and ramps.
  for (const s of [-1, 1]) k.box([x, 50.42, z + s * 2.22], [length, 0.99, 1.84], 0xa8a49b);
  for (const [a, b, thin] of deckParts(x - length / 2, x + length / 2, z))
   k.box([(a + b) / 2, thin ? 50.7075 : 50.42, z], [b - a, thin ? 0.415 : 0.99, 2.6], 0xa8a49b);
  const centre = (start + end) / 2,
   len = end - start;
  for (const s of [-1, 1]) {
   k.box([x, 50.81, z + s * 3.11], [length, 0.22, 0.2], 0xd5c8b1);
   k.box([x, 50.63, z + s * 3.14], [length, 0.09, 0.04], iron);
   k.box([x, 50.927, z + s * 2.87], [length, 0.024, 0.48], 0xe2dccc);
   for (const d of [2.28, 2.36, 2.44]) k.box([x, 50.93, z + s * d], [length, 0.03, 0.047], cream);
   for (let u = x - length / 2 + 2; u < x + length / 2; u += 2)
    k.box([u, 50.94, z + s * 2.87], [0.028, 0.009, 0.48], steel);
   for (const d of [1.3, span]) {
    const y = h + d * (n === 4 ? 0.118 : 0.09);
    k.box([centre, y - 0.109, z + s * d], [len, 0.26, 0.15], steel);
    k.box([centre, y - 0.25, z + s * d], [len, 0.05, 0.21], 0xb4aca0);
   }
  }
  k.box([centre, h - 0.1, z], [len, 0.24, 0.26], iron);
  const {posts, shelters} = roofBays(start, end, z);
  for (const [i, u] of posts.entries()) {
   // At a subway well the post becomes a pair beside it under a cross beam, an approximation.
   const pair = blocked(u, u, z);
   for (const d of pair ? [-1.5, 1.5] : [0]) {
    k.post([u, (50.9 + h) / 2, z + d], 0.122, 0.122, h - 50.9, steel, 8);
    k.box([u, 51.14, z + d], [0.37, 0.46, 0.37], iron);
   }
   if (pair) k.box([u, h - 0.83, z], [0.2, 0.3, 3.2], steel);
   k.box([u, h - 0.68, z], [0.31, 0.4, 0.32], steel);
   for (const s of [-1, 1]) {
    k.bar([u, h - 0.98, z], [u, h - 0.06, z + s * 1.45], 0.083, steel, 6);
    k.bar([u, h - 0.16, z], [u, h + 0.16, z + s * span], 0.108, steel, 6);
    k.box([u, h - 0.19, z + s * 1.3], [4.32, 0.09, 0.16], cream, 'lamp');
   }
   if (i % 3 === 1) board(k, u, z + 1.3, n, h - 0.12);
  }
  for (const b of shelters) {
   for (const d of [-1.75, 0, 1.75]) k.box([b + d, 52.01, z], [0.085, 2.22, 0.108], steel);
   for (const d of [-0.875, 0.875]) k.box([b + d, 52.14, z], [1.67, 1.81, 0.048], glass);
   for (const y of [51.22, 52.35, 53.08]) k.box([b, y, z], [3.62, 0.095, 0.134], y === 52.35 ? cream : steel);
   for (const s of [-1, 1]) k.bench(b, 50.915, z + s * 0.53, s === 1 ? 0 : Math.PI);
  }
 }
}

// Raked cab with a continuous windscreen. Local +x points out of the carriage.
export function cab(k: Kit, x: number, z: number, sign: number) {
 k.at([x, 0, z], sign === 1 ? 0 : Math.PI, () => {
  function section(points: number[][], width: number, color: number) {
   const shape = new T.Shape(points.map(([u, v]) => new T.Vector2(u, v)));
   k.add(new T.ExtrudeGeometry(shape, {depth: width, bevelEnabled: false}), [0, 0, -width / 2], color);
  }
  section(
   [
    [10.8, 0.46],
    [13.28, 0.66],
    [13.54, 1.33],
    [13.2, 1.73],
    [10.8, 1.73]
   ],
   2.77,
   0xbb3029
  );
  section(
   [
    [10.8, 1.73],
    [13.2, 1.73],
    [11.78, 3.15],
    [10.8, 3.15]
   ],
   2.71,
   0x1b2933
  );
  section(
   [
    [10.8, 3.15],
    [11.78, 3.15],
    [11.24, 3.46],
    [10.8, 3.46]
   ],
   2.48,
   0xdedcd4
  );
  k.box([13.51, 0.72, 0], [0.58, 0.23, 0.37], iron);
  for (const d of [-0.85, 0.85]) k.box([13.5, 1.27, d], [0.16, 0.17, 0.37], cream, 'lamp');
 });
}
