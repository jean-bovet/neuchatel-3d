import * as T from 'three';
import {type Kit, type XY, cream, iron, glass, stone} from './shared/kit';
import {front} from './shared/craft';

const ivory = 0xf4efe0,
 teal = 0x215157,
 red = 0xa53528;

// Local x runs from the quay to the tip of the pier. This is an original
// passenger launch silhouette, not a model of a specific vessel or sailing.
export function passengerLaunch(k: Kit, length: number) {
 const mid = length * 0.56;
 k.at([mid, 0, -5.66], 0, () => {
  const hull = new T.Shape();
  hull.moveTo(-14.5, -2.26);
  hull.quadraticCurveTo(-14.3, -3.08, -11, -3.12);
  hull.lineTo(7, -3.12);
  hull.quadraticCurveTo(12.44, -3.04, 15.82, 0);
  hull.quadraticCurveTo(12.44, 3.04, 7, 3.12);
  hull.lineTo(-11, 3.12);
  hull.quadraticCurveTo(-14.3, 3.08, -14.5, 2.26);
  hull.closePath();
  for (const [y, h, color] of [
   [-0.38, 0.59, 0x253533],
   [0.21, 0.22, red],
   [0.43, 0.74, ivory],
   [1.17, 0.15, iron],
   [1.32, 0.16, ivory]
  ]) {
   const g = new T.ExtrudeGeometry(hull, {depth: h, bevelEnabled: false, curveSegments: 9});
   k.add(g.rotateX(Math.PI / 2), [0, y + h, 0], color);
  }
  k.box([-0.75, 2.61, 0], [21.9, 2.29, 4.92], ivory);
  k.box([-0.75, 3.81, 0], [23.65, 0.19, 5.98], ivory);
  k.box([-0.75, 3.71, 0], [23.72, 0.092, 6.02], teal);
  for (const end of [-11.73, 10.23]) {
   for (let j = -2; j <= 2; j++) {
    k.box([end, 2.79, j * 0.924], [0.086, 1.37, 0.813], glass, j === 0 ? 'pane' : 'solid');
    k.box([end, 3.1, j * 0.924], [0.142, 0.05, 0.92], ivory);
   }
   k.box([end, 1.94, 0], [0.116, 0.138, 4.84], teal);
  }
  k.post([15.41, 2.41, 0], 0.051, 0.044, 1.89, ivory);
  k.post([15.41, 3.39, 0], 0.084, 0.075, 0.151, ivory, 8, 'lamp');
  k.post([12.32, 1.74, 0], 0.459, 0.381, 0.56, iron, 12);
  k.post([12.32, 2.05, 0], 0.493, 0.51, 0.085, ivory);
  for (const side of [-1, 1]) {
   for (let j = 0; j < 14; j++) {
    const x = -10.84 + 1.55 * j;
    if (j === 2) {
     k.box([x, 2.53, side * 2.48], [1.37, 2.11, 0.088], teal);
     for (const dx of [-0.32, 0.32]) k.box([x + dx, 2.8, side * 2.54], [0.51, 1.27, 0.06], glass);
    } else k.box([x, 2.77, side * 2.47], [1.37, 1.39, 0.084], glass, j % 4 ? 'solid' : 'pane');
    k.box([x, 3.12, side * 2.53], [1.42, 0.047, 0.055], ivory);
   }
   for (const [a, b, y, z] of [
    [-13.94, -8.65, 1.46, 2.79],
    [-6.89, 8.8, 1.46, 2.97],
    [-12.44, 10.9, 3.89, 2.84]
   ]) {
    for (let x = a; x <= b; x += 1.16) k.post([x, y + 0.47, z * side], 0.032, 0.032, 0.94, ivory, 6);
    for (const h of [0.45, 0.91]) k.bar([a, y + h, z * side], [b, y + h, z * side], 0.033, h > 0.8 ? 0x8c6340 : ivory);
   }
   for (const x of [-9, 3.2, 8.4]) k.add(new T.TorusGeometry(0.31, 0.078, 6, 18), [x, 4.41, side * 2.92], red);
   for (const x of [-11.5, -4, 5.7, 9]) k.post([x, 0.94, 3.151 * side], 0.154, 0.154, 0.97, 0x24394d, 8);
   k.bar([8.8, 2.37, side * 2.97], [13.3, 2.37, side * 1.54], 0.05, ivory);
   k.bar([13.3, 2.37, side * 1.54], [15.54, 2.37, 0], 0.05, ivory);
   k.post([13.3, 1.92, side * 1.54], 0.047, 0.047, 0.9, iron);
   for (const x of [10.2, 11.7]) {
    k.post([x, 1.92, (2.97 - (x - 8.8) * 0.317) * side], 0.026, 0.026, 0.91, ivory, 6);
   }
   for (let j = 0; j < 5; j++) {
    const x = 10.94 + j * 0.28;
    k.box([x, 1.76, side * 1.42], [0.23, 0.14, 1.23], 0x996b43);
   }
   k.post([11.52, 1.6, side * 1.42], 0.135, 0.125, 0.29, iron);
   for (let i = 0; i < 6; i++) {
    const x = -10.28 + i * 1.77;
    k.box([x, 4.28, side * 1.71], [0.59, 0.13, 1.51], teal);
    k.box([x - 0.29, 4.42, side * 1.71], [0.11, 0.88, 1.51], teal);
    if (i % 2 === 0) k.post([x, 5.02, side * 2.46], 0.054, 0.054, 2.29, ivory, 7);
   }
   k.box([7.29, 5.14, side * 1.91], [3.7, 1.11, 0.078], glass);
   for (const dx of [-1.78, -0.59, 0.59, 1.78]) k.box([7.29 + dx, 5.14, side * 1.96], [0.076, 1.16, 0.076], ivory);
  }
  k.box([-5.51, 6.13, 0], [11.73, 0.18, 5.27], 0xe5dcc8);
  k.box([7.29, 4.27, 0], [3.8, 0.91, 3.89], ivory);
  k.box([7.29, 5.13, 0], [3.7, 1.06, 3.8], glass);
  k.box([7.29, 5.82, 0], [4.18, 0.25, 4.18], ivory);
  for (let i = -2; i <= 2; i++) k.box([9.17, 5.14, 0.9 * i], [0.071, 1.16, 0.068], ivory);
  k.post([2.3, 5.48, 0], 0.67, 0.56, 3.29, teal, 16);
  k.post([2.3, 6.6, 0], 0.605, 0.589, 0.34, ivory, 16);
  k.post([2.3, 7.06, 0], 0.59, 0.59, 0.27, iron, 16);
  k.post([6.36, 7.54, 0], 0.083, 0.055, 3.49, cream);
  k.bar([6.36, 8.03, -1], [6.36, 8.03, 1], 0.046, ivory);
  k.box([6.36, 7.24, 0], [0.39, 0.25, 1.74], cream);
  k.post([-14.22, 2.89, 0], 0.04, 0.037, 2.86, ivory);
  k.box([-14.86, 3.83, 0], [1.28, 0.93, 0.04], red);
  k.box([-14.86, 3.83, 0], [0.63, 0.16, 0.047], ivory);
  k.box([-14.86, 3.83, 0], [0.16, 0.63, 0.047], ivory);
  for (const d of [-1, 1]) {
   k.bar([d * 11, 1.47, 2.87], [d * 13.12, 0.77, 4.19], 0.033, iron);
   k.post([d * 13.12, 0.79, 4.19], 0.104, 0.104, 0.21, iron, 8);
   k.bar([-7.74 + d * 0.69, 2.38, 3.04], [-7.74 + d * 0.69, 1.64, 4.48], 0.043, iron);
   for (const [z, y] of [
    [3.04, 1.91],
    [4.48, 1.18]
   ])
    k.post([-7.74 + d * 0.69, y, z], 0.031, 0.031, 0.93, iron);
  }
  k.add(new T.BoxGeometry(1.47, 0.11, 1.84).rotateX(0.475), [-7.74, 1.115, 3.77], 0x9c9e90);
 });
}

export function landing(k: Kit) {
 // The mapped water edge, with an inset pedestrian deck following its bends.
 const edge: XY[] = [
  [312.6, -25],
  [340.1, -44],
  [355.6, -54.4],
  [374.1, -66],
  [393.4, -78.8],
  // The stone apron in portEast.ts turns the corner from here.
  [401, -83.7]
 ];
 for (let i = 1; i < edge.length; i++)
  front(k, edge[i], edge[i - 1], L => {
   k.box([L / 2, 0.49, -2.45], [L + 0.3, 2.47, 5.31], 0x887f71);
   k.box([L / 2, 1.79, -2.45], [L + 0.26, 0.14, 5.39], 0xc4bca7);
   for (let u = 0.38; u < L; u += 0.8) {
    k.box([u, 1.84, 0.201], [0.785, 0.19, 0.38], cream);
    for (let j = 0; j < 4; j++)
     k.box([u, 1.51 - j * 0.368, 0.215], [0.776, 0.349, 0.066], (j + Math.round(u)) % 2 ? 0x928776 : 0xa1937a);
   }
   for (let u = 2.8; u < L - 1; u += 5.92) {
    if ((i === 1 && Math.abs(u - 7.29) < 2) || (i === 2 && u < 4.3) || (i === 3 && u > 16.7) || (i === 5 && u < 4.1))
     continue;
    k.post([u, 2.01, -0.26], 0.104, 0.09, 0.36, iron, 8);
    k.post([u, 2.22, -0.26], 0.156, 0.158, 0.08, iron, 8);
   }
   if (i === 4) {
    for (let u = 3.2; u < L - 2; u += 4.1) k.bench(u, 1.86, -2.5, 0);
    for (const u of [1.05, L - 1.05]) {
     k.box([u, 2.21, -2.43], [1.12, 0.68, 1.21], stone);
     for (let j = 0; j < 6; j++)
      k.add(
       new T.IcosahedronGeometry(0.338, 1),
       [u + 0.39 * Math.sin(j), 2.74, -2.43 + 0.39 * Math.cos(j)],
       j % 2 ? 0x51733c : 0x486336,
       'leaves'
      );
    }
   }
  });
 // Town face of B69BA9AE. Reduce the painted lake scene to two colour bands.
 front(k, [348.717, -59.067], [361.268, -67.365], L => {
  k.box([L / 2, 2.54, 0.04], [L, 1.42, 0.1], 0x467497);
  k.box([L / 2, 4.17, 0.04], [L, 1.84, 0.1], ivory);
  for (const x of [0.5, 6]) {
   k.post([x, 5.43, 0.16], 0.052, 0.04, 7.1, iron, 6);
   k.box([x + 0.4, 7.65, 0.16], [0.8, 2.4, 0.04], x < 1 ? 0x305374 : ivory);
  }
 });
 for (const [a, b, c, d] of [
  [359.2, -56.9, 347.7, -49.3],
  [364.7, -62.1, 358.5, -58],
  [347.7, -49.3, 344.2, -54.6],
  [361.3, -67.4, 364.7, -62.1]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, 2.35, 0.111], [L, 5.5, 0.27], ivory);
   const bays = Math.round(L / 1.47);
   for (let j = 0; j < bays; j++) {
    const x = (L * (j + 0.5)) / bays;
    k.box([x, 3.49, 0.29], [L / bays - 0.152, 1.83, 0.09], glass, j % 3 ? 'solid' : 'pane');
    k.box([x, 4.09, 0.35], [L / bays, 0.053, 0.07], teal);
    k.box([x, 2.37, 0.33], [L / bays - 0.08, 0.29, 0.18], stone);
   }
   k.box([L / 2, 4.67, 0.74], [L + 0.21, 0.12, 1.68], ivory);
   k.box([L / 2, 4.82, 1.53], [L + 0.24, 0.289, 0.139], teal);
   k.box([L / 2, 5.11, 0.07], [L + 0.11, 0.14, 0.44], iron);
   if (L > 12) {
    for (const x of [0.21, L - 0.21]) k.post([x, 3.31, 1.38], 0.071, 0.066, 2.75, teal, 8);
    for (const x of [2.1, 6.5, 10.8]) {
     k.box([x, 4.593, 1.14], [2.65, 0.065, 0.182], cream, 'lamp');
     k.box([x, 4.227, 0.431], [1.05, 0.32, 0.12], cream);
     for (let j = 0; j < 7; j++) k.box([x + (j - 3) * 0.105, 4.23, 0.497], [0.063, j % 2 ? 0.1 : 0.136, 0.02], teal);
    }
   }
  });
 }
}
