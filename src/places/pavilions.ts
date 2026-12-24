import * as T from 'three';
import {type Kit, cream, iron, glass, oak} from './shared/kit';
import {front, sash} from './shared/craft';
export {ethno} from './men';

const timber = 0xce9b63,
 green = 0x376661;

// Bains des Dames, 5BAE95. Interpret the horseshoe of changing rooms and
// the fir gallery described by the city in Vivre la Ville, 2013 no. 31.
export function dames(k: Kit) {
 for (const [a, b, c, d, n] of [
  [-589.18, 213.88, -606.92, 222.52, 10],
  [-614.54, 226.2, -632.26, 234.8, 10],
  [-586.75, 214.76, -582.33, 223.74, 5],
  [-628.61, 246.23, -633.13, 236.9, 5]
 ]) {
  front(k, [a, b], [c, d], L => {
   const w = L / n;
   k.box([L / 2, 3.97, 0.04], [L, 6.57, 0.27], 0xd9b68a);
   k.box([L / 2, 1.31, 1.14], [L, 2.87, 2.74], 0x93816a);
   k.box([L / 2, 2.81, 1.14], [L, 0.21, 2.92], timber);
   for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    k.box([x, 4.04, 0.21], [w - 0.15, 2.37, 0.21], i % 2 ? 0xb77c4c : timber);
    k.box([x, 4.01, 0.36], [w - 0.41, 2.16, 0.13], green);
    for (let j = -2; j <= 2; j++) k.box([x + j * 0.18, 4.01, 0.43], [0.027, 2.1, 0.035], 0x284843);
    k.box([x, 5.98, 0.33], [w - 0.17, 1.2, 0.093], glass, 'pane');
    k.box([x, 6.01, 0.45], [0.055, 1.23, 0.09], cream);
    k.box([x, 5.32, 0.46], [w, 0.15, 0.44], cream);
    k.box([i * w, 4.67, 2.21], [0.126, 3.67, 0.14], timber);
    k.bar([i * w, 5.39, 2.18], [i * w, 6.94, 0.19], 0.083, timber, 6);
    for (const s of [-1, 1]) k.bar([x + s * w * 0.47, 2.92, 2.27], [x - s * w * 0.47, 3.71, 2.27], 0.036, cream, 5);
   }
   k.box([L / 2, 3.74, 2.26], [L, 0.109, 0.14], oak);
   k.add(new T.BoxGeometry(L, 0.13, 2.63).rotateX(0.27), [L / 2, 6.84, 1.22], 0xcbd8d3);
   k.box([L / 2, 6.47, 2.49], [L, 0.15, 0.16], green);
  });
 }
 front(k, [-604.46, 227.66], [-612, 231.34], L => {
  k.box([L / 2, 5, 0.08], [L, 10, 0.28], 0xe5c292);
  for (const y of [2.76, 6.39, 9.67]) k.box([L / 2, y, 0.27], [L + 0.25, 0.22, 0.66], cream);
  for (let i = 0; i < 3; i++) {
   const x = (L * (i + 0.5)) / 3;
   k.arch(x, 2.79, 0.3, 1.98, 3.27);
   k.box([x, 4.27, 0.42], [0.086, 2.93, 0.09], cream);
   sash(k, x, 8.03, 0.27, 1.23, 1.85, green);
  }
  k.box([L / 2, 2.64, 2.12], [L + 0.51, 0.32, 4.52], timber);
  for (let i = 0; i <= 6; i++) k.post([(L * i) / 6, 1.22, 3.94], 0.14, 0.14, 2.6, oak);
  for (const x of [0.12, L - 0.12]) k.box([x, 6.31, 0.35], [0.34, 7.24, 0.46], 0xab593f);
 });
}

// Plan station 0433BF. Only the upper approach is represented. Approximate
// the local grade with the sampled terrain and keep the stepped car parked.
export function funiculaire(k: Kit) {
 front(k, [-93.55, -715.54], [-100.35, -715.42], L => {
  k.box([L / 2, 123, 0.13], [L, 7.86, 0.35], 0xe4ca98);
  k.box([L / 2, 122.09, 0.38], [3.91, 5.07, 0.23], 0x17292d);
  k.box([L / 2, 124.62, 1.04], [L + 0.54, 0.26, 2.68], green);
  k.box([L / 2, 124.13, 0.51], [3.24, 0.69, 0.16], green);
  for (const x of [0.64, L - 0.64]) sash(k, x, 122.21, 0.34, 0.79, 2.02);
  for (let i = 0; i < 5; i++) sash(k, ((i + 0.5) * L) / 5, 125.71, 0.34, 0.86, 1.13);
 });
 const level = (z: number) => 120.24 - (z + 715) * 0.33;
 const x = -96.94;
 for (let i = 0; i < 40; i++) {
  const z = -715.5 + i * 0.74,
   y = level(z);
  k.box([x, y - 0.27, z], [2.13, 0.21, 0.24], oak);
  k.add(new T.BoxGeometry(3.85, 0.68, 0.79).rotateX(0.319), [x, y - 0.67, z], 0x938b7e);
 }
 for (const s of [-1, 1]) {
  const u = x + s * 0.57;
  k.bar([u, level(-715.5), -715.5], [u, level(-686.5), -686.5], 0.081, iron, 6);
  const edge = x + s * 1.88;
  for (let i = 0; i <= 15; i++) {
   const z = -715.5 + 1.9 * i;
   k.post([edge, level(z) + 0.36, z], 0.037, 0.037, 1.36, iron, 6);
  }
  k.bar([edge, level(-715.5) + 1, -715.5], [edge, level(-687) + 1, -687], 0.056, green);
 }
 for (let j = 0; j < 4; j++) {
  const z = -713.51 + j * 2.13,
   y = level(z);
  k.box([x, y + 1.84, z], [2.57, 2.86, 2.15], 0xe7e6da);
  k.box([x, y + 0.91, z], [2.61, 0.79, 2.19], 0x799c38);
  k.box([x, y + 2.17, z], [2.63, 1.51, 1.91], glass, 'pane');
  k.box([x, y + 3.31, z], [2.73, 0.17, 2.27], iron);
  if (j === 3) {
   k.box([x, y + 2.17, z + 1.09], [2.35, 1.55, 0.09], glass, 'pane');
   k.box([x, y + 2.17, z + 1.16], [0.069, 1.58, 0.09], iron);
   for (const s of [-1, 1]) k.box([x + s * 0.94, y + 0.98, z + 1.12], [0.23, 0.16, 0.069], cream, 'lamp');
  }
 }
}
