import * as T from 'three';
import {type Kit, cream, iron, glass, oak, stone} from './shared/kit';
import {front} from './shared/craft';
import {banner} from './shared/flags';

export function southGarden(k: Kit) {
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
  const mount = new T.Vector3(5.99, 45.22, 0.18);
  const hoist = new T.Vector3(6.18, 46.16, 1.46);
  const yaw = -0.19;
  const rise = new T.Vector3(-0.135 * Math.cos(yaw), 1, 0.135 * Math.sin(yaw));
  const rope = hoist.clone().add(new T.Vector3(-0.074, 0, 0));
  const top = rope.clone().addScaledVector(rise, 0.83);
  const foot = rope.clone().addScaledVector(rise, -1.11);
  const silver = 0xc0c6c6;
  k.box(mount.toArray(), [0.16, 0.24, 0.12], 0x777e7b);
  k.bar(mount.toArray(), foot.toArray(), 0.027, silver);
  k.bar(foot.toArray(), top.toArray(), 0.032, silver);
  k.add(new T.SphereGeometry(0.052, 12, 8), top.toArray(), 0xd4d8d5);
  const ropeTop = hoist.clone().addScaledVector(rise, 0.75);
  const ropeFoot = hoist.clone().addScaledVector(rise, -1.03);
  k.bar(ropeFoot.toArray(), ropeTop.toArray(), 0.008, 0xe1ddd0);
  for (const y of [0.7, -0.7]) {
   const clip = hoist.clone().addScaledVector(rise, y);
   k.bar(
    clip
     .clone()
     .add(new T.Vector3(-0.062, 0, 0))
     .toArray(),
    clip.toArray(),
    0.012,
    silver
   );
  }
  k.attach(banner(1.49, 1.42, true), hoist.toArray(), yaw);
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
