import {IcosahedronGeometry} from 'three';
import {front} from './shared/craft';
import {walk} from './shared/ground';
import {iron, type Kit} from './shared/kit';

// Approximate sections and fittings, see docs/places/jeunes-rives.md.
export function beachPark(k: Kit) {
 front(k, [879, -172], [795, -86], length => {
  // Broad lower landing and three pale seating steps with expansion joints.
  for (let i = 0; i < 30; i++) {
   const x = ((i + 0.5) * length) / 30;
   for (let j = 0; j < 4; j++) {
    const depth = j === 0 ? 2.45 : 0.56;
    k.box(
     [x, 1.46 + 0.19 * j, j === 0 ? 2.9 : 1.955 - 0.56 * j],
     [length / 30 - 0.014, 1.45, depth],
     i % 4 ? 0xd7cdba : 0xded4c2
    );
   }
  }
 });
 // Narrow bays of grass between the shade trees and circulation paths.
 walk(
  k,
  [
   [807, -116],
   [816, -125]
  ],
  6,
  0x72924b,
  0.12,
  'solid',
  1.3
 );
 walk(
  k,
  [
   [834, -141],
   [856, -163],
   [876, -182]
  ],
  6,
  0x78984f,
  0.12,
  'solid',
  1.3
 );
 // Slatted changing block on the park side. Ventilation above each door.
 k.at([846, k.height(846, -162) + 0.25, -162], 0.77, () => {
  k.box([0, -0.36, 0], [13, 0.74, 5.8], 0xb4ac98);
  k.box([0, 1.36, 0], [11.9, 2.72, 3.8], 0x99734e);
  k.box([0, 2.77, 0], [12.86, 0.19, 5.11], 0x645948);
  for (let i = -3; i <= 3; i++) {
   const x = i * 1.65;
   k.box([x, 1.16, 1.92], [1.39, 2.28, 0.09], 0x524335);
   k.box([x, 1.06, 1.98], [1.28, 2.06, 0.07], 0xbe9566);
   k.fine(local => {
    for (let j = -4; j <= 4; j++) local.box([x + j * 0.137, 1.06, 2.03], [0.101, 2, 0.04], 0xb0865c);
    local.box([x + 0.45, 1.02, 2.09], [0.19, 0.04, 0.08], iron);
   });
  }
 });
 for (const [x, z] of [
  [813, -121],
  [834, -142],
  [859, -164],
  [873, -180],
  [914, -192]
 ])
  k.trees.push([x, z, 2.5]);
 for (const [x, z] of [
  [901, -185],
  [925, -204],
  [960, -223],
  [991, -236]
 ])
  k.bench(x, k.height(x, z) + 0.1, z, 0.55);
 // Divide the two mapped stone bank runs into bays, each with a stair.
 for (const [x, z, u, v] of [
  [917.55, -157.94, 953.79, -185.58],
  [953.79, -185.58, 1025.12, -227.41]
 ]) {
  front(k, [u, v], [x, z], length => {
   const count = Math.round(length / 1.38);
   const stone = new IcosahedronGeometry(1);
   for (let i = 0; i < count; i++) {
    const a = (i + 0.5) / count;
    if (Math.abs(a - 0.5) * length < 2.15) continue;
    for (let j = 0; j < 3; j++) {
     const r = 0.86 + k.random() * 0.48;
     const shade = [0x8d8677, 0xbbae95, 0xa09883, 0x827e73][Math.floor(k.random() * 4)];
     k.at(
      [a * length + k.random() * 0.45, 0.06 + j * 0.56 + k.random() * 0.35, -j * 1.29 + k.random() * 0.7],
      k.random() * 6,
      () => {
       k.add(stone, [0, 0, 0], shade, 'solid', [r, 0.62 * r, 0.88 * r]);
      }
     );
    }
   }
   k.at([length / 2, 0, 0], 0, () => {
    for (let j = 0; j < 17; j++) k.box([0, 1.75 - j * 0.162, -4.9 + j * 0.39], [3.65, 1.16, 0.4], 0xcfc6b1);
    for (const side of [-1, 1]) {
     const dx = side * 1.54;
     for (let j = 0; j <= 4; j++) k.post([dx, 2.78 - j * 0.648, -4.9 + j * 1.56], 0.046, 0.046, 1.04, iron, 6);
     k.bar([dx, 3.3, -4.9], [dx, 0.708, 1.34], 0.052, iron);
    }
   });
  });
 }
}
