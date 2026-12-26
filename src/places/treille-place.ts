import {Kit, type Place, type XY, iron, stone, oak, cream, glass} from './shared/kit';
import {cafe} from './shared/craft';
import {shoppingStreet} from './seyon-place';
import {walk} from './shared/ground';

// Both sides use the eaves and wall endpoints in the survey. The optional
// last value selects shop details, keeping the terrace clear of awnings.
const fronts = [
 [74.51, -7.44, 57.45, -2.39, 21, 3],
 [79.79, -9.75, 74.51, -7.44, 20.9, 5],
 [97.93, -17.5, 79.79, -9.75, 20.2, 6],
 [101.37, -18.06, 98.59, -16.8, 21.8, 2],
 [112.29, -23.44, 101.37, -18.06, 21.8, 8],
 [66.88, 5.33, 74.04, 2.25, 22.7, 1],
 [74.04, 2.25, 81.11, -0.83, 22.7, 10],
 [81.11, -0.83, 88.86, -4.39, 18.9, 14],
 [88.86, -4.39, 96.85, -8.04, 19.3, 22],
 [96.85, -8.04, 115.41, -17.21, 21.5, 11]
];
const axis: XY[] = [
 [48.4, 0.1],
 [57.2, 2.9],
 [66.4, 0.04],
 [78.5, -4.46],
 [96.9, -12.87],
 [113.7, -20.48],
 [118.3, -23.1]
];

function diningRoom(k: Kit, L: number, i: number) {
 if (i !== 7 && i !== 8) return false;
 const brass = 0xcba25f,
  paint = 0x492829;
 k.box([L / 2, 1.68, 0.25], [L, 3.88, 0.26], paint);
 for (const y of [0.35, 2.98, 3.6]) k.box([L / 2, y, 0.41], [L, 0.065, 0.17], brass);
 for (let j = 0; j < 5; j++) {
  const x = (L * (j + 0.5)) / 5,
   w = L / 5 - 0.14;
  const door = i === 7 && j === 4;
  k.box([x, 1.6, 0.41], [w, 2.57, 0.12], oak);
  k.box([x, 1.81, 0.5], [w - 0.18, 2.01, 0.07], glass, j % 2 ? 'pane' : 'solid');
  k.box([x, 2.37, 0.55], [w, 0.067, 0.12], brass);
  if (door) {
   k.box([x + 0.43, 1.24, 0.62], [0.056, 0.57, 0.081], brass);
   continue;
  }
  k.post([x, 2.59, 0.61], 0.018, 0.018, 0.76, iron);
  k.post([x, 2.22, 0.61], 0.226, 0.09, 0.23, cream, 12, 'pane');
  k.box([x, 0.83, 0.55], [w, 0.083, 0.36], stone);
  for (const side of [-1, 1]) k.box([x + side * 0.46, 1.124, 0.583], [0.238, 0.49, 0.059], cream);
 }
 return true;
}

export const place: Place = {draw: treille};
function treille(k: Kit) {
 shoppingStreet(k, fronts, diningRoom);
 walk(k, axis, 10.96, 0xb4ab99, 0.233);
 walk(k, axis, 4.04, 0x757372, 0.257, 'asphalt');
 for (const sign of [-1, 1]) {
  const edge: XY[] = axis.map(([x, z], i) => [x + sign * (i < 2 ? 0 : 0.83), z + sign * (i < 2 ? 2.06 : 1.87)]);
  walk(k, edge, 0.34, 0x645f57, 0.28);
  walk(k, edge, 0.13, 0xc6bdab, 0.293);
 }
 for (const [x, z] of [
  [79.5, -2.96],
  [83.33, -4.65],
  [87.16, -6.43]
 ])
  cafe(k, x, z, 1.82, 0xa12b30, 0.269);
 for (const [x, z] of [
  [62.7, -2.08],
  [76.9, -6.53],
  [94.5, -13.87],
  [108, -19.85]
 ]) {
  const y = k.height(x, z) + 0.24;
  k.lamp(x, y, z, 3.87);
  for (const s of [-1, 1]) {
   k.post([x + s * 0.88, y + 0.26, z - s * 0.4], 0.26, 0.34, 0.54, stone, 10);
   k.post([x + s * 0.88, y + 0.575, z - s * 0.4], 0.26, 0.26, 0.09, iron, 10);
   k.post([x + s * 0.88, y + 0.83, z - s * 0.4], 0.31, 0.25, 0.48, 0x4a6839, 10, 'leaves');
  }
 }
}
