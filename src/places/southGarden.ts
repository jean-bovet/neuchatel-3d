import * as T from 'three';
import {type Kit, cream, iron, glass, oak, stone} from './shared/kit';
import {front} from './shared/craft';
import {banner} from './shared/flags';

function windowCross(k: Kit, x: number, y: number, w: number, h: number, split = true) {
 k.box([x, y, 0.134], [w + 0.314, h + 0.34, 0.241], stone);
 k.box([x, y, 0.268], [w, h, 0.081], glass);
 if (split) {
  k.box([x, y, 0.34], [0.131, h, 0.16], stone);
  k.box([x, y + h * 0.145, 0.34], [w, 0.121, 0.16], stone);
 }
 for (let i = 1; i < 5; i++) k.box([x, y + h * (i / 5 - 0.5), 0.324], [w, 0.024, 0.027], iron);
 for (const side of [-1, 1]) k.box([x + side * w * 0.26, y, 0.321], [0.027, h, 0.04], iron);
 k.box([x, y - h / 2 - 0.105, 0.204], [w + 0.48, 0.144, 0.43], stone);
}

export function southGarden(k: Kit) {
 // Sparse longer blades in the interiors of the two mapped hill lawns.
 k.fine(d => {
  const blade = new T.Shape();
  blade.moveTo(-0.009, 0);
  blade.lineTo(0.01, 0);
  blade.lineTo(0.037, 0.12);
  blade.closePath();
  const leaf = new T.ShapeGeometry(blade);
  for (const [x, z, w, h] of [
   [-120, -160, 3, 5],
   [-103, -158, 2, 2],
   [-100, -156, 2, 2]
  ])
   for (let i = 0; i < w * h * 3; i++) {
    const u = x + d.random() * w,
     v = z + d.random() * h,
     y = d.height(u, v);
    for (let j = 0; j < 3; j++)
     d.add(leaf.clone().rotateY(d.random() * Math.PI * 2), [u, y - 0.012, v], j === 0 ? 0x75874b : 0x57713a, 'leaves');
   }
 });
 // Facets 4 and 14 meet at the short arcade overlooking the walled garden.
 front(k, [-118.1, -176.3], [-132.8, -173.7], L => {
  for (const y of [39.68, 51.63]) k.box([L / 2, y, 0.16], [L, 0.24, 0.46], stone);
  k.box([L / 2, 51.86, 0.27], [L, 0.21, 0.57], oak);
  for (const x of [1.46, 4.47, 7.47, 10.47, 13.32]) {
   windowCross(k, x, 49.67, 1.51, 2.14);
   windowCross(k, x, 46.27, 1.67, 2.08);
   if (x < 11) windowCross(k, x, 42.09, 1.13, 1.96, false);
  }
  for (const x of [2.46, 7.43, 12.45]) {
   k.box([x, 52.78, -1.38], [1.58, 2.018, 2.16], 0xab8751);
   k.box([x, 52.86, -0.259], [1.18, 1.57, 0.113], glass);
   for (const dx of [-0.29, 0, 0.29]) k.box([x + dx, 52.86, -0.19], [0.036, 1.57, 0.056], iron);
   for (const side of [-1, 1]) {
    k.add(new T.BoxGeometry(1.25, 0.151, 2.77).rotateZ(-side * 0.67), [x + side * 0.475, 54.12, -1.28], 0x794431);
    k.post([x + side * 0.86, 53.98, -0.072], 0.073, 0.059, 0.45, stone, 7);
    k.add(new T.SphereGeometry(0.102, 8, 6), [x + side * 0.86, 54.26, -0.072], stone);
   }
   k.post([x, 54.71, -0.066], 0.076, 0.024, 0.52, iron, 6);
  }
  k.bar([0.221, 39.75, 0.335], [0.221, 51.77, 0.335], 0.076, iron);
  // One inclined mast between windows. The cloth's local Y axis follows the shaft.
  const tilt = Math.atan2(1.55, 2.2);
  k.box([5.97, 45.08, 0], [0.16, 0.23, 0.24], iron);
  k.bar([5.97, 45.08, 0.08], [5.97, 47.28, 1.63], 0.033, 0xa7afb2, 10, 0.022);
  k.add(new T.SphereGeometry(0.048, 10, 8), [5.97, 47.28, 1.63], 0xc6cacc);
  const flag = banner(1.42, 1.42, true);
  flag.rotation.x = tilt;
  k.attach(flag, [5.97, 47.28 - 0.8 * Math.cos(tilt), 1.63 - 0.8 * Math.sin(tilt)]);
 });
 front(k, [-115.4, -169.6], [-118.1, -176.3], L => {
  k.box([L / 2, 41.81, 0.119], [L, 6.77, 0.248], stone);
  k.box([L / 2, 45.12, 0.219], [L, 0.154, 0.395], cream);
  k.box([L / 2, 52.97, 0.181], [L, 0.188, 0.54], oak);
  windowCross(k, L * 0.66, 48.06, 0.87, 1.026, false);
  windowCross(k, L * 0.69, 41.28, 0.69, 1.09, false);
  for (const x of [0.38, L - 0.43]) k.box([x, 47.24, 0.162], [0.209, 0.267, 0.51], cream);
  k.box([L / 2, 43.61, 0.41], [L, 0.16, 0.89], stone);
  for (let j = 0; j < 9; j++) {
   const x = ((j + 0.5) * L) / 9;
   k.arch(x, 43.7, 0.262, L / 9 - 0.132, 0.878, true, 0xd5c094);
   k.box([(j * L) / 9, 44.02, 0.393], [0.11, 0.998, 0.31], stone);
  }
  k.box([L / 2, 44.78, 0.328], [L, 0.21, 0.71], stone);
  k.box([L / 2, 44.94, 0.51], [L, 0.101, 0.53], iron);
  k.arch(1.52, 38.62, 0.29, 1.98, 3.91, true, 0x71532e);
  k.arch(1.52, 38.62, 0.41, 1.61, 3.62, true, 0x392d22);
  k.box([1.52, 40.48, 0.51], [0.073, 3.28, 0.086], oak);
  for (let j = 0; j < 6; j++) k.box([L - 0.236, 45.53 + j * 1.18, 0.135], [0.31, 0.54, 0.226], stone);
  k.box([L / 2, 53.61, -0.74], [1.21, 1.59, 1.66], oak);
  k.box([L / 2, 53.75, 0.117], [0.771, 0.941, 0.114], glass);
  for (const s of [-1, 1])
   k.add(new T.BoxGeometry(0.98, 0.14, 1.88).rotateZ(-s * 0.66), [L / 2 + s * 0.39, 54.67, -0.721], 0x694333);
 });
}
