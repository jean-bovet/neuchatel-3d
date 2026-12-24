import * as T from 'three';
import {type Kit, cream, stone, iron, oak, glass} from './shared/kit';
import {front, sash} from './shared/craft';
import {sidewalk, walk} from './shared/ground';

// Survey wall ends in local metres. Bay spacing, masonry and entry details
// are interpretations. School references: cantonal reports 19.019 and 101.124.
function doors(k: Kit, x: number, y: number, w: number) {
 k.box([x, y + 1.41, 0.54], [w, 2.82, 0.2], oak);
 for (const side of [-1, 1]) {
  k.box([x + side * w * 0.242, y + 1.64, 0.67], [w * 0.41, 1.96, 0.08], glass, 'pane');
  k.box([x + side * 0.12, y + 1.25, 0.75], [0.052, 0.54, 0.073], 0xd3ab6c);
 }
 for (let i = 0; i < 3; i++) k.box([x, y - 0.12 - i * 0.15, 0.74 + i * 0.34], [w + 0.72 + i * 0.21, 0.24, 0.87], stone);
}

// Collège de la Promenade, street elevation 3157AE.
export function promenade(k: Kit) {
 const wall = [450.34, -196.33, 478.11, -214.71];
 sidewalk(k, wall, 3.15, 0.29, 0xb9ac96);
 front(k, [wall[0], wall[1]], [wall[2], wall[3]], L => {
  k.box([L / 2, 12.58, 0.06], [L, 17.59, 0.21], 0xe0bc80);
  for (let j = 0; j < 9; j++) k.box([L / 2, 4.73 + j * 0.48, 0.2], [L, 0.45, 0.18], j % 2 ? 0xc8aa80 : 0xc1a277);
  for (const y of [8.99, 9.27, 12.91, 16.83, 20.74, 21.13]) k.box([L / 2, y, 0.32], [L + 0.34, 0.2, 0.63], cream);
  for (let i = 0; i < 11; i++) {
   const x = ((i + 0.5) * L) / 11;
   if (i === 5) {
    k.arch(x, 5.63, 0.41, 2.67, 3.34);
    doors(k, x, 5.72, 2.35);
    for (const s of [-1, 1]) k.box([x + s * 1.48, 6.93, 0.51], [0.25, 3.94, 0.63], stone);
    k.box([x, 9.04, 0.72], [3.67, 0.32, 1.49], cream);
   } else sash(k, x, 7.01, 0.31, 1.58, 2.42);
   for (const y of [11.05, 14.91, 18.83]) {
    sash(k, x, y, 0.21, 1.65, 2.53);
    k.box([x, y + 1.48, 0.41], [2.18, 0.16, 0.49], stone);
   }
   if (i === 0 || i === 10 || i === 5)
    for (const s of [-1, 1]) {
     k.box([x + s * 1.36, 14.98, 0.32], [0.29, 11.37, 0.41], 0xd2ad72);
     k.box([x + s * 1.36, 20.48, 0.45], [0.53, 0.28, 0.55], cream);
    }
  }
  for (let i = 0; i < 56; i++) k.box([((i + 0.5) * L) / 56, 20.92, 0.49], [0.22, 0.26, 0.36], stone);
 });
}

// C93505, historic Breguet block. Preserve the long unbroken sill lines.
export function denis(k: Kit) {
 walk(
  k,
  [
   [897, -437],
   [901.5, -427],
   [905, -418]
  ],
  8,
  0xb8b3a6,
  0.23
 );
 sidewalk(k, [924.62, -449.15, 869.94, -424.28], 5.3, 0.22, 0xada594);
 front(k, [924.62, -449.15], [869.94, -424.28], L => {
  const w = L / 20;
  k.box([L / 2, 13.38, 0.05], [L, 16.42, 0.26], 0xdab87d);
  for (let j = 0; j < 4; j++) {
   const y = 7.81 + j * 3.83;
   k.box([L / 2, y - 1.21, 0.31], [L, 0.19, 0.64], cream);
   for (let i = 0; i < 20; i++) {
    if (!j && i >= 8 && i <= 11) continue;
    const x = w * (i + 0.5);
    k.box([x, y, 0.21], [2.57, 2.27, 0.14], 0x654f3c);
    k.box([x, y, 0.31], [2.38, 2.08, 0.1], glass, i % 4 === j ? 'pane' : 'solid');
    k.box([x, y + 0.59, 0.41], [2.43, 0.069, 0.14], cream);
    for (const s of [-1, 1]) k.box([x + s * 0.45, y, 0.41], [0.063, 2.1, 0.11], cream);
    if ((i * 3 + j) % 7 === 1) k.box([x, y + 0.51, 0.49], [2.51, 1.22, 0.08], 0xcabda5);
   }
  }
  k.box([L / 2, 21.35, 0.48], [L + 0.51, 0.28, 1.49], iron);
  k.box([L / 2, 7.73, 0.24], [w * 4, 3.54, 0.21], 0x4a514e);
  for (const s of [-1, 1]) {
   doors(k, L / 2 + s * 1.69, 6.62, 3.15);
   k.box([L / 2 + s * 4.72, 7.88, 2.8], [0.21, 3.27, 0.21], iron);
  }
  k.box([L / 2, 9.54, 1.81], [12.56, 0.68, 3.86], iron);
  for (let i = 0; i < 10; i++) k.box([L / 2, 6.49 - i * 0.155, 1.22 + i * 0.43], [11 + i * 0.24, 0.23, 0.94], 0xbbb4a6);
  for (const s of [-1, 1]) k.bar([L / 2 + s * 5, 7.54, 1.2], [L / 2 + s * 5, 6.04, 5.23], 0.046, iron);
 });
}

// E10BEC, central pavilion and two pairs of wings on Beaux-Arts.
export function piaget(k: Kit) {
 sidewalk(k, [795.19, -316.66, 824.11, -335.68], 4.95, 0.24, 0xb4ad9d);
 for (const [a, b, c, d, top, n] of [
  [795.19, -316.66, 806.16, -324.2, 20.6, 4],
  [806.36, -325.29, 811.76, -328.86, 24.5, 3],
  [812.84, -328.63, 824.11, -335.68, 20.6, 4],
  [784.82, -311.91, 793.29, -315.41, 21.8, 2],
  [825.04, -338.42, 832.65, -343.28, 21.8, 2]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, (top + 4) / 2, 0.11], [L, top - 4, 0.33], 0xe4ca9b);
   for (const h of [6.31, 10.34, 10.6, 15.06, top - 0.64, top - 0.25])
    k.box([L / 2, h, 0.39], [L + 0.12, 0.21, 0.78], stone);
   for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) * L) / n;
    if (n === 3 && j === 1) {
     k.arch(x, 6.11, 0.35, 2.58, 3.99);
     doors(k, x, 6.28, 2.32);
     for (let i = 0; i < 10; i++) k.box([x, 6.16 - 0.16 * i, 0.86 + 0.33 * i], [3.41 + i * 0.14, 0.23, 0.78], stone);
    } else sash(k, x, 8.26, 0.32, 1.52, 2.71);
    sash(k, x, 12.81, 0.32, 1.72, 2.99);
    k.arch(x, 15.99, 0.38, 1.88, 3.39);
    k.box([x, 17.61, 0.49], [0.083, 3.24, 0.1], cream);
    k.box([x, 18.46, 0.49], [1.81, 0.085, 0.1], cream);
    if (n === 3) sash(k, x, 21.78, 0.36, 1.19, 1.64);
   }
   for (const x of [0.23, L - 0.23]) {
    for (let h = 5.5; h < top - 0.7; h += 0.54) k.box([x, h, 0.42], [0.47, 0.508, 0.41], stone);
   }
   if (n === 3) {
    k.box([L / 2, 10.53, 0.92], [L - 0.84, 0.32, 1.92], cream);
    k.box([L / 2, 11.57, 1.77], [L - 1, 0.117, 0.111], iron);
    for (let i = 0; i <= 28; i++) k.box([0.5 + (i * (L - 1)) / 28, 11.09, 1.77], [0.039, 0.98, 0.039], iron);
   }
  });
 }
}

// Shared campus 9AA414. Projecting teaching blocks step up from the railway.
export function conservatoire(k: Kit) {
 walk(
  k,
  [
   [968, -861],
   [1004, -879],
   [1040, -897],
   [1065, -910]
  ],
  14,
  0xb3b3aa,
  0.25
 );
 for (const [x, z] of [
  [978, -862],
  [989, -867.5],
  [1009, -877.5],
  [1020, -883],
  [1031, -888.5]
 ]) {
  k.at([x, k.height(x, z) + 0.25, z], 0.464, () => {
   k.box([0, 0.28, 0], [4.39, 0.58, 1.53], 0x979991);
   k.box([0, 0.61, 0.77], [4.42, 0.11, 0.42], oak);
   for (let j = -2; j <= 2; j++)
    k.add(new T.IcosahedronGeometry(0.63, 1), [j * 0.78, 0.78, -0.12], j % 2 ? 0x516e3f : 0x738343, 'leaves');
  });
 }
 const black = 0x273337;
 for (const [a, b, c, d, h, n] of [
  [1009.42, -890.47, 991.55, -881.49, 63.59, 5],
  [983.31, -877.22, 965.4, -868.3, 53.7, 2],
  [1035.68, -903.42, 1017.81, -894.45, 57.2, 3],
  [1061.9, -916.39, 1044.06, -907.43, 60.4, 4],
  [991.55, -881.49, 984.66, -894.61, 63.59, 5],
  [1002.84, -903.62, 1009.42, -890.47, 63.59, 5],
  [1017.81, -894.45, 1011.14, -907.78, 57.2, 3],
  [1029.13, -916.72, 1035.68, -903.42, 57.2, 3],
  [1044.06, -907.43, 1037.22, -920.76, 60.4, 4],
  [976.55, -890.68, 983.31, -877.22, 53.7, 2],
  [1073.3, -938.67, 941.11, -873.11, 63.1, 5]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, (h + 43) / 2, 0.026], [L, h - 43, 0.16], black);
   const count = Math.round(L / 1.59),
    w = L / count;
   for (let row = 0; row < n; row++) {
    const y = h - 1.92 - row * 3.27;
    k.box([L / 2, y + 1.44, 0.17], [L, 0.94, 0.34], 0xe2e4de);
    for (let i = 0; i < count; i++) {
     const accent = (i + row * 3) % 11;
     k.box(
      [w * (i + 0.5), y, 0.159],
      [w - 0.087, 2.02, 0.068],
      accent < 2 ? 0xb9c947 : 0x334f5e,
      accent < 2 ? 'solid' : 'pane'
     );
    }
   }
   k.box([L / 2, h, 0.13], [L, 0.19, 0.48], black);
  });
 }
}
