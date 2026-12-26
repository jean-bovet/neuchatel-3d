import type {Kit, Place, XY} from './shared/kit';
import {front} from './shared/craft';
import {strip, walk} from './shared/ground';

const frame = 0x233944,
 metal = 0x5d787f;
const corners: XY[] = [
 [675.8, -721.2],
 [702.5, -734.7],
 [706.5, -728.9],
 [710, -722],
 [693.3, -713.5],
 [677.6, -710.8]
];

function draw(k: Kit) {
 for (let i = 0; i < corners.length; i++) {
  front(k, corners[i], corners[(i + 1) % corners.length], L => {
   const n = Math.round(L / 1.44);
   for (let j = 0; j <= n; j++) {
    const x = (j * L) / n;
    k.box([x, 75.27, 0.075], [0.042, 49.88, 0.132], frame);
    k.box([x, 100.09, -0.41], [0.085, 0.13, 1.32], metal);
    k.box([x, 100.71, -0.33], [0.062, 1.23, 0.072], frame);
   }
   for (let j = 1; j <= 15; j++) {
    const y = 50.4 + j * 3.3;
    k.box([L / 2, y, 0.073], [L + 0.13, 0.062, 0.18], frame);
    for (let a = 1; a < n; a += 2) {
     k.box([(a * L) / n, y - 0.105, 0.21], [0.174, 0.22, 0.24], frame);
     k.box([(a * L) / n, y - 0.105, 0.347], [0.062, 0.071, 0.054], metal);
    }
   }
   k.box([L / 2, 50.67, 0.11], [L, 0.35, 0.31], frame);
   for (const h of [100.52, 101.21]) k.box([L / 2, h, -0.33], [L, 0.067, 0.084], frame);
  });
 }
 // The measured flat canopy lacks supports in the source roof mesh.
 front(k, [674.4, -715.5], [655, -705.8], L => {
  k.box([L / 2, 53.88, -2.55], [L, 0.096, 5.13], 0xbecad0);
  for (let j = 0; j <= 5; j++) {
   const x = 0.43 + (j * (L - 0.86)) / 5;
   for (const z of [-0.38, -4.74]) k.post([x, 52.12, z], 0.092, 0.092, 3.48, frame);
   k.box([x, 53.92, -2.55], [0.087, 0.17, 5.22], metal);
  }
  for (const z of [0, -5.12]) k.box([L / 2, 53.79, z], [L, 0.31, 0.16], metal);
 });
 strip(k, [648, -702], [677, -715], 13.5, 0xa49e98, 0.22);
 strip(k, [677, -707], [711, -718], 11.6, 0xb6afa6, 0.25);
 const road: XY[] = [
  [655, -684],
  [687.3, -698.9],
  [698.6, -703.2],
  [729.3, -710.7]
 ];
 walk(k, road, 12.4, 0xaca79f, 0.264);
 walk(k, road, 8.4, 0x777673, 0.304);
 strip(k, [651, -692], [687, -706], 2.54, 0x797854, 0.29);
 for (let j = 0; j < 10; j++) {
  const x = 653 + j * 3.51,
   z = -692.8 - j * 1.36;
  k.trees.push([x, z, 1.36]);
  if (j % 3 === 0) k.lamp(x + 0.69, k.height(x, z) + 0.25, z + 1.62, 4.49);
 }
 for (let j = 0; j < 6; j++) {
  const x = 697.8 + j * 2.61,
   z = -707.16 - j * 0.64;
  strip(k, [x, z], [x + 1.96, z + 7.98], 0.235, 0xe4dcc2, 0.36);
 }
}

export const place: Place = {draw};
