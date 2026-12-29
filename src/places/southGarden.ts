import * as T from 'three';
import {type Kit, cream, iron, glass, oak, stone} from './shared/kit';
import {front} from './shared/craft';
import {banner} from './shared/flags';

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
  // The pinned edge of the cloth sits in the pole sleeve for its whole height.
  const x = 5.97,
   z = 1.65,
   hoist = 46.24;
  k.box([x, 45.52, 0.14], [0.19, 0.34, 0.32], iron);
  k.bar([x, 45.52, 0.28], [x, 47.04, z], 0.042, iron);
  k.bar([x, 45.48, z], [x, 47.04, z], 0.028, iron);
  k.add(new T.SphereGeometry(0.064, 10, 8), [x, 47.06, z], 0xc29b4e);
  for (const y of [hoist - 0.67, hoist + 0.67]) {
   k.add(new T.TorusGeometry(0.029, 0.006, 6, 12).rotateX(Math.PI / 2), [x, y, z], 0x684539);
  }
  k.attach(banner(1.42, 1.42), [x + 0.022, hoist, z], -0.36);
 });
 front(k, [-115.4, -169.6], [-118.1, -176.3], L => {
  // Leave the lower window open between the four runs of stone cladding.
  const bay = L * 0.69;
  const left = bay - 0.39,
   right = bay + 0.39;
  k.box([left / 2, 41.81, 0.119], [left, 6.77, 0.248], stone);
  k.box([(right + L) / 2, 41.81, 0.119], [L - right, 6.77, 0.248], stone);
  k.box([bay, 39.58, 0.119], [0.78, 2.31, 0.248], stone);
  k.box([bay, 43.51, 0.119], [0.78, 3.37, 0.248], stone);

  k.box([L / 2, 45.12, 0.219], [L, 0.154, 0.395], cream);
  k.box([L / 2, 52.97, 0.181], [L, 0.188, 0.54], oak);
  for (const x of [0.38, L - 0.43]) k.box([x, 47.24, 0.162], [0.209, 0.267, 0.51], cream);
  k.box([L / 2, 43.61, 0.41], [L, 0.16, 0.89], stone);
  for (let j = 0; j < 9; j++) {
   const x = ((j + 0.5) * L) / 9;
   k.arch(x, 43.7, 0.262, L / 9 - 0.132, 0.878, true, 0xd5c094);
   k.box([(j * L) / 9, 44.02, 0.393], [0.11, 0.998, 0.31], stone);
  }
  k.box([L / 2, 44.78, 0.328], [L, 0.21, 0.71], stone);
  k.box([L / 2, 44.94, 0.51], [L, 0.101, 0.53], iron);
  k.arch(1.52, 38.62, 0.29, 2.17, 3.79, false, 0xb1935c);
  k.arch(1.52, 38.62, 0.41, 1.67, 3.48, false, 0x392d22);
  k.box([1.52, 40.48, 0.51], [0.073, 3.28, 0.086], oak);
  for (let j = 0; j < 6; j++) k.box([L - 0.236, 45.53 + j * 1.18, 0.135], [0.31, 0.54, 0.226], stone);
  k.box([L / 2, 53.61, -0.74], [1.21, 1.59, 1.66], oak);
  k.box([L / 2, 53.75, 0.117], [0.771, 0.941, 0.114], glass);
  for (const s of [-1, 1])
   k.add(new T.BoxGeometry(0.98, 0.14, 1.88).rotateZ(-s * 0.66), [L / 2 + s * 0.39, 54.67, -0.721], 0x694333);
 });
}
