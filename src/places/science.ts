import * as T from 'three';
import {type Kit, type XY, glass, stone, cream, iron} from './shared/kit';
import {front, sash} from './shared/craft';

// Points sampled along the curved outer wall of the survey model.
export const arc: XY[] = [
 [-22.39, 13.93],
 [-15.41, 18.55],
 [-9.32, 20.6],
 [-4.01, 21.25],
 [-0.79, 21.16],
 [4.48, 20.23],
 [9.5, 18.35],
 [14.08, 15.58],
 [16.02, 13.97]
];
export {duerrenmatt} from './cdn';
export function observatoire(k: Kit) {
 // The Hirsch pavilion's metal dome sits on a round stone drum.
 const metal = 0xbfc3c3,
  lead = 0x646b71;
 k.at([1856.18, 0, -1062.53], 0.694, () => {
  k.post([0, 57.89, 0], 4.95, 4.95, 8.06, stone, 48);
  for (let j = 0; j < 16; j++) k.post([0, 56.4 + j * 0.326, 0], 4.97, 4.97, 0.044, 0x93744f, 48);
  for (let i = 0; i < 48; i++)
   k.at([0, 0, 0], (i * Math.PI) / 24, () => {
    k.box([0, 61.55, 4.98], [0.31, 0.38, 0.42], cream);
    if (i % 12 === 0)
     for (const s of [-1, 1]) {
      k.box([s * 0.37, 59.01, 5], [0.61, 2.39, 0.17], cream);
      k.box([s * 0.37, 59.01, 5.11], [0.44, 2.19, 0.093], glass);
     }
   });
  k.post([0, 61.92, 0], 5.22, 5.22, 0.29, lead, 48);
  k.add(new T.SphereGeometry(5.03, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.924, 1), [0, 62, 0], metal);
  for (let j = 0; j < 12; j++)
   k.add(
    new T.TorusGeometry(5.04, 0.038, 5, 36, Math.PI).scale(1, 0.924, 1).rotateY((j * Math.PI) / 12),
    [0, 62, 0],
    lead
   );
  for (const x of [-0.74, 0.74])
   k.add(new T.TorusGeometry(5.06, 0.11, 6, 36, Math.PI).scale(1, 0.924, 1).rotateY(Math.PI / 2), [x, 62, 0], lead);
  k.add(
   new T.CylinderGeometry(5.08, 5.08, 1.48, 36, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.924, 1),
   [0, 62, 0],
   0xd7dad8
  );
 });
 front(k, [1871.7, -1068.45], [1867.33, -1064.86], L => {
  k.box([L / 2, 54.93, -2.68], [L + 0.25, 3.87, 7.12], 0x948471);
  k.box([L / 2, 56.21, 1.13], [L + 0.78, 0.25, 2.26], 0xb9af9c);
  for (let i = 0; i < 14; i++) k.box([L / 2, 56.98 + i * 0.288, 0.359], [L, 0.028, 0.038], 0x9f855e);
  k.box([L / 2, 57.64, 0.14], [L, 7.16, 0.38], stone);
  for (const x of [L * 0.31, L * 0.69]) sash(k, x, 58.89, 0.43, 1.28, 2.61);
  for (const h of [56.96, 60.64, 61.17]) k.box([L / 2, h, 0.38], [L + 0.21, 0.18, 0.72], cream);
 });
 front(k, [1865.92, -1066.07], [1863.01, -1063.79], L => {
  k.box([L / 2, 54.56, 1.88], [4.86, 2.77, 4.28], 0xae9f89);
  k.box([L / 2, 55.99, 3.96], [3.45, 0.16, 2.67], 0xbab09f);
  k.box([L / 2, 58.61, 0.17], [L, 5.38, 0.38], stone);
  k.box([L / 2, 58.7, 0.46], [1.91, 3.44, 0.21], 0x553a29);
  for (const dx of [-0.43, 0.43]) k.box([L / 2 + dx, 59.16, 0.63], [0.67, 1.74, 0.13], glass);
  for (let j = 0; j < 7; j++) k.box([L / 2, 57.13 - j * 0.16, 0.87 + j * 0.34], [3.01, 0.22, 1.12], cream);
  for (const s of [-1, 1]) {
   k.bar([L / 2 + s * 1.43, 58.1, 0.78], [L / 2 + s * 1.43, 57.03, 3.42], 0.046, iron);
   for (const t of [0, 0.5, 1]) k.post([L / 2 + s * 1.43, 57.61 - 1.07 * t, 0.78 + 2.64 * t], 0.039, 0.039, 0.98, iron);
  }
 });
 for (const [x, z] of [
  [1854, -1057],
  [1856, -1056],
  [1858, -1056],
  [1860, -1057],
  [1870, -1061],
  [1872, -1062],
  [1874, -1063]
 ]) {
  k.add(new T.SphereGeometry(1, 10, 6).scale(1.59, 1.01, 1.18), [x, k.height(x, z) + 0.55, z], 0x344f32, 'leaves');
 }
}
