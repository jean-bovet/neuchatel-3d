import * as T from 'three';
import {type Kit, glass, iron, oak} from './shared/kit';

const white = 0xfaf3df,
 red = 0xb32e23,
 black = 0x24292a,
 brass = 0xdc9932;

// A Three Lakes paddle steamer. Approximate profile after Trivapor's
// Neuchâtel history. Local x runs forward, positive z faces the pontoon.
export function portSteamer(k: Kit) {
 const hull = new T.Shape();
 hull.moveTo(-21, 0);
 hull.quadraticCurveTo(-21, -3, -14, -3);
 hull.lineTo(13, -3);
 hull.quadraticCurveTo(19, -3, 24, 0);
 hull.quadraticCurveTo(19, 3, 13, 3);
 hull.lineTo(-14, 3);
 hull.quadraticCurveTo(-21, 3, -21, 0);
 for (const [y, h, c] of [
  [-0.46, 0.62, black],
  [0.16, 0.25, red],
  [0.41, 1.05, white],
  [1.46, 0.12, iron],
  [1.58, 0.09, oak]
 ]) {
  k.add(
   new T.ExtrudeGeometry(hull, {depth: h, curveSegments: 6, bevelEnabled: false}).rotateX(Math.PI / 2),
   [0, y + h, 0],
   c
  );
 }
 // Saloon and raised wheelhouse, with an open foredeck.
 k.box([-1, 2.8, 0], [31, 2.32, 4.64], white);
 k.box([-1, 4, 0], [33, 0.18, 5.96], white);
 k.box([5, 4.7, 0], [3.52, 1.23, 3.9], oak);
 k.box([5, 5.82, 0], [3.48, 1.13, 3.8], glass, 'pane');
 k.box([5, 6.46, 0], [3.98, 0.21, 4.28], white);
 for (const x of [3.23, 6.77]) for (let i = -2; i <= 2; i++) k.box([x, 5.83, i * 0.94], [0.09, 1.19, 0.085], oak);
 k.box([-9.5, 6.19, 0], [14.8, 0.16, 5.65], white);
 k.box([-9.5, 6.07, 0], [14.85, 0.11, 5.7], red);
 for (const s of [-1, 1]) {
  for (const x of [-16.52, 14.52]) k.box([x, 2.93, s * 1.07], [0.09, 1.24, 1.93], glass);
  for (let j = 0; j < 21; j++) {
   const x = -15.72 + j * 1.47;
   if (j === 17) {
    k.box([x, 2.75, s * 2.34], [1.46, 2.18, 0.11], oak);
    for (const d of [-1, 1]) k.box([x + d * 0.34, 3, s * 2.41], [0.58, 1.38, 0.06], glass);
   } else k.box([x, 2.98, s * 2.33], [1.31, 1.34, 0.09], glass, j % 3 ? 'solid' : 'pane');
   k.box([x, 3.31, s * 2.4], [1.43, 0.055, 0.06], oak);
  }
  k.box([-1, 2.22, s * 2.37], [31, 0.11, 0.11], oak);
  for (const x of [-13, -11, -9, -7, -5, 5, 7, 9, 11, 13]) {
   k.bar([x, 0.96, 2.98 * s], [x, 0.96, 3.05 * s], 0.17, brass, 9);
   k.bar([x, 0.96, 3.05 * s], [x, 0.96, 3.07 * s], 0.126, black, 9);
  }
  for (let j = 0; j < 8; j++) {
   const x = -16.5 + j * 2;
   k.post([x, 5.1, s * 2.59], 0.056, 0.056, 2.05, white, 6);
   k.box([x + 0.48, 4.35, s * 1.65], [0.58, 0.13, 1.6], oak);
   k.box([x + 0.48, 4.19, s * 1.65], [0.29, 0.24, 1.21], iron);
   k.box([x + 0.23, 4.62, s * 1.65], [0.1, 0.65, 1.6], oak);
  }
  for (const x of [3.3, 4.45, 5.6, 6.72]) k.box([x, 5.83, s * 1.91], [0.09, 1.17, 0.11], oak);
  // Paddle boxes, recessed fan grilles and the red blades below the guards.
  k.box([0, 3.89, s * 3.95], [9, 0.29, 3.14], white);
  for (const [radius, depth, z, c] of [
   [3.55, 2.49, 4.24, white],
   [2.85, 0.08, 5.5, black],
   [0.71, 0.1, 5.59, white]
  ]) {
   const arc = new T.Shape();
   arc.absarc(0, 0, radius, 0, Math.PI, false);
   arc.closePath();
   k.add(new T.ExtrudeGeometry(arc, {depth, bevelEnabled: false, curveSegments: 10}), [0, 0.87, s * z - depth / 2], c);
  }
  k.box([0, 0.78, 4.24 * s], [7.13, 0.22, 2.52], red);
  for (let j = 0; j <= 12; j++) {
   const a = (j * Math.PI) / 12;
   k.bar([0, 0.87, s * 5.56], [2.96 * Math.cos(a), 0.87 + 2.96 * Math.sin(a), s * 5.56], 0.085, white, 5);
  }
  for (let j = -2; j <= 2; j++) k.box([j * 0.89, 0.27, 4.18 * s], [0.15, 0.86, 2.27], red);
  for (const [a, b, y, z] of [
   [-17, 15, 4.08, 2.8],
   [-16, -4, 1.66, 2.86],
   [4, 8, 1.66, 2.86],
   [10, 15, 1.66, 2.86]
  ]) {
   for (let x = a; x <= b; x += 2) k.post([x, y + 0.47, z * s], 0.033, 0.033, 0.94, white, 5);
   for (const h of [0.48, 0.94]) k.bar([a, y + h, z * s], [b, y + h, z * s], 0.045, h > 0.9 ? oak : white);
  }
  k.bar([15, 2.6, s * 2.86], [23.7, 2.6, 0], 0.052, oak);
  k.post([19.35, 2.13, s * 1.43], 0.04, 0.04, 0.94, white);
  k.bar([-16, 2.6, s * 2.86], [-19.2, 2.6, s * 2], 0.05, oak);
  k.bar([-19.2, 2.6, s * 2], [-20.64, 2.6, 0], 0.05, oak);
  k.post([-19.2, 2.13, s * 2], 0.04, 0.04, 0.94, white);
  k.post([23.7, 2.13, s * 0.04], 0.04, 0.04, 0.94, white);
  k.bar([0, 9.1, 0], [s * 5, 4.1, s * 2.64], 0.025, iron, 4);
  for (const x of [-10, 11]) k.add(new T.TorusGeometry(0.32, 0.078, 5, 14), [x, 4.56, s * 2.91], red);
 }
 for (const [y, h, c] of [
  [6.28, 4.48, brass],
  [9.46, 1.92, black],
  [10.45, 0.19, iron]
 ]) {
  k.post([0, y, 0], 0.97, 0.97, h, c, 18);
 }
 k.post([15.94, 6.45, 0], 0.126, 0.068, 9.64, oak, 8);
 k.bar([15.94, 9, -1.43], [15.94, 9, 1.43], 0.062, white);
 k.bar([15.94, 11.17, 0], [23.66, 1.64, 0], 0.028, iron);
 k.post([15.94, 11.32, 0], 0.11, 0.11, 0.22, white, 6, 'lamp');
 k.post([-20.1, 3.42, 0], 0.055, 0.048, 3.56, oak);
 k.box([-20.91, 4.34, 0], [1.63, 1.63, 0.05], red);
 k.box([-20.91, 4.34, 0], [0.31, 1.02, 0.06], white);
 k.box([-20.91, 4.34, 0], [1.02, 0.31, 0.06], white);
 for (const s of [-1, 1]) k.post([s * 12, 1.16, 3.06], 0.19, 0.19, 1.17, black, 8);
}

export function moorings(k: Kit, lines = k) {
 const slope = Math.atan2(0.97, 3.74);
 k.add(new T.BoxGeometry(1.8, 0.13, 4.02).rotateX(slope), [9, 1.13, 4.82], 0xa99c86);
 for (const s of [-1, 1]) {
  const x = 9 + s * 0.85;
  k.bar([x, 2.6, 2.95], [x, 1.63, 6.69], 0.047, white);
  for (const [y, z] of [
   [2.13, 2.95],
   [1.16, 6.69]
  ])
   k.post([x, y, z], 0.04, 0.04, 0.96, iron);
  lines.bar([s * 12, 1.62, 2.85], [s * 14, 0.91, 6.59], 0.047, 0x476b83);
 }
}
