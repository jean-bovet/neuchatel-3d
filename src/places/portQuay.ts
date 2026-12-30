import * as T from 'three';
import {type Kit, iron, oak} from './shared/kit';
import {front} from './shared/craft';

const linen = 0xffefd0,
 green = 0x175957,
 coral = 0xb74732;

function table(k: Kit, x: number, y: number, z: number, colour: number) {
 k.post([x, y + 0.38, z], 0.092, 0.063, 0.76, iron, 6);
 k.post([x, y + 0.76, z], 0.48, 0.48, 0.074, linen, 10);
 k.post([x, y + 0.88, z], 0.073, 0.094, 0.17, colour, 6);
 for (const s of [-1, 1]) {
  k.box([x + s * 0.76, y + 0.45, z], [0.45, 0.084, 0.51], colour);
  k.box([x + s * 0.95, y + 0.69, z], [0.081, 0.55, 0.51], colour);
  for (const d of [-1, 1]) k.box([x + s * 0.76, y + 0.21, z + d * 0.19], [0.37, 0.43, 0.054], iron);
 }
}

function shade(k: Kit, colour: number) {
 k.post([0, 1.4, 0], 0.053, 0.043, 2.8, oak, 7);
 k.post([0, 2.52, 0], 1.96, 0.14, 0.64, colour, 10);
 k.post([0, 2.13, 0], 1.96, 1.96, 0.15, colour, 10);
 k.post([0, 2.05, 0], 0.17, 0.12, 0.19, linen, 8, 'lamp');
 for (const z of [-0.84, 0.84]) table(k, 0, 0, z, green);
}

// A low timber platform beside the western footpath. The water side
// remains open for through traffic between the first two piers.
function terrace(k: Kit) {
 k.box([0, 2, -0.2], [14.8, 0.54, 3.4], oak);
 for (let j = 0; j < 16; j++) k.box([0, 2.29, -1.79 + j * 0.212], [14.81, 0.05, 0.203], 0xb78c60);
 for (const s of [-1, 1]) {
  k.box([s * 7, 2.53, -0.2], [0.52, 0.51, 3.21], green);
  for (let j = 0; j < 8; j++)
   k.add(new T.IcosahedronGeometry(0.31, 0), [s * 7, 2.94, j * 0.39 - 1.56], j % 2 ? 0x638044 : 0x45603a);
 }
 for (const x of [-4.4, 0, 4.4]) k.at([x, 2.315, -0.2], 0, () => shade(k, iron));
}

// Wrap the ticket pavilion with a boardwalk on piles. Leave a continuous
// walking lane outside the tables and bring both ends back to the coping.
function pavilion(k: Kit) {
 const length = 19.6;
 k.box([length / 2, 1.71, 1.68], [length, 0.31, 4.94], oak);
 for (let i = 0; i < 23; i++) k.box([length / 2, 1.89, -0.68 + i * 0.214], [length, 0.05, 0.206], 0xbe966f);
 for (let j = 0; j <= 10; j++) {
  const x = (j * length) / 10;
  k.post([x, 1.07, 4.06], 0.138, 0.124, 3.04, iron, 7);
  k.post([x, 2.63, 4.06], 0.14, 0.14, 0.13, linen, 7);
  k.post([x, 2.78, 4.06], 0.043, 0.043, 0.24, iron, 6);
  if (j % 3 === 1) k.post([x, 2.99, 4.06], 0.116, 0.098, 0.23, linen, 7, 'lamp');
 }
 for (const h of [2.22, 2.51, 2.9]) {
  k.box([length / 2, h, 4.06], [length, 0.072, 0.072], h > 2.8 ? oak : iron);
  for (const x of [0, length]) k.box([x, h, 2.16], [0.07, 0.072, 3.8], iron);
 }
 for (const x of [0, length]) k.post([x, 2.39, 0.26], 0.049, 0.049, 1.02, iron, 6);
 for (const x of [4.6, 7.45, 12.15, 15]) table(k, x, 1.915, 1.35, coral);
}

export function portQuay(k: Kit) {
 front(k, [340.1, -44], [312.6, -25], () => {
  k.at([17.6, 0, -3.6], 0, () => terrace(k));
  k.at([3.1, 1.86, -2.5], 0, () => shade(k, iron));
 });
 front(k, [359.2, -56.9], [347.7, -49.3], () => k.at([-2.9, 0, 0], 0, () => pavilion(k)));
 // Estimated summer layout beside the ticket office, short of the third ramp.
 front(k, [361.3, -67.4], [364.7, -62.1], () => {
  k.box([3.1, 1.59, 2.6], [7.8, 0.58, 5.2], oak);
  for (const x of [1, 5.1]) {
   k.at([x, 1.88, 3.55], 0, () => shade(k, 0xfffdf7));
   k.box([x, 2.24, 1.33], [1.38, 0.72, 0.7], oak);
   for (const d of [-0.36, 0.36]) k.add(new T.IcosahedronGeometry(0.48, 1), [x + d, 2.86, 1.33], 0x45603a, 'leaves');
  }
 });
 // Footway and service-road ends in the local OSM extract. Grade each
 // approach from the surveyed inland end down to the boarding sill.
 for (const [a, b] of [
  [
   [313.3, -38.02],
   [318.6, -29.15]
  ],
  [
   [336.49, -54.04],
   [342.01, -45.28]
  ],
  [
   [365.68, -73.22],
   [371.53, -64.39]
  ],
  [
   [390.04, -87.67],
   [395.17, -79.97]
  ]
 ] as const) {
  const rise = k.height(a[0], a[1]) + 0.21 - 1.94;
  front(k, [...a], [...b], L => {
   const slope = Math.atan2(rise, L);
   k.add(new T.BoxGeometry(Math.hypot(L, rise), 0.27, 3.12).rotateZ(slope), [L / 2, 1.805 + rise / 2, 0], 0xd2c4ac);
   for (const s of [-1, 1]) k.bar([0, 1.94, s * 1.44], [L, 1.94 + rise, s * 1.44], 0.052, iron, 4);
   for (let j = 0; j < 4; j++)
    k.box([0.24 + j * 0.16, 1.96 + (rise * (0.24 + j * 0.16)) / L, 0], [0.08, 0.026, 2.68], 0xd69942);
  });
 }
}
