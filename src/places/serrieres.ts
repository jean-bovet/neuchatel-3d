import * as T from 'three';
import {type Kit, glass, cream, stone, iron, oak} from './shared/kit';
import {front} from './shared/craft';
import {valley, railWalk} from './serrieresWater';
import {millRoof, industrialBay} from './suchard';

// Local survey wall ends and eaves. Industrial bays and ornamental profiles
// interpreted from the city's Suchard, Neuchâtel–Serrières heritage walk.
function mill(k: Kit, walls: number[][], brick: boolean) {
 for (const [a, b, c, d, base, top, n, rows, fall = 0] of walls) {
  front(k, [a, b], [c, d], L => {
   const w = L / n,
    h = (top - base - 0.6) / rows;
   const wall = brick ? 0xa85841 : 0xe1c399,
    frame = brick ? 0x633931 : 0x977853;
   k.box([L / 2, (base + top) / 2 - 0.55, 0.085], [L, top - base + 1.1, 0.23], wall);
   for (let j = 0; j < rows; j++) {
    const y = top - 0.56 - (j + 0.5) * h;
    k.box([L / 2, y - h * 0.48, 0.26], [L, 0.18, 0.42], frame);
    for (let i = 0; i < n; i++) {
     const x = (i + 0.5) * w;
     if (brick) {
      industrialBay(k, x, y, w, h, i, j, rows);
      continue;
     }
     k.box([x, y, 0.24], [w - 0.51, h - 0.73, 0.13], frame);
     k.box([x, y, 0.35], [w - 0.72, h - 0.96, 0.09], glass, (i + j) % 4 ? 'solid' : 'pane');
     for (const s of [-1, 1]) {
      k.box([x + (s * (w - 0.72)) / 6, y, 0.43], [0.059, h - 0.93, 0.09], cream);
      k.box([x, y + (s * (h - 0.96)) / 6, 0.43], [w - 0.69, 0.068, 0.09], cream);
     }
     k.box([x, y - h / 2 + 0.39, 0.42], [w - 0.39, 0.15, 0.43], stone);
    }
   }
   for (let i = 0; i <= n; i++) {
    const x = i * w;
    k.box([x, (base + top) / 2, 0.31], [0.27, top - base, 0.42], brick ? 0xbe7053 : stone);
    k.box([x, top - 0.77 + (fall * i) / n, 0.49], [0.49, 0.56, 0.49], frame);
   }
   if (brick) millRoof(k, L, top, fall, n);
   else {
    k.box([L / 2, top - 0.27, 0.39], [L + 0.28, 0.29, 0.97], cream);
    k.box([L / 2, top - 0.06, 0.46], [L + 0.36, 0.14, 1.18], iron);
   }
  });
 }
}
export function suchard(k: Kit) {
 // C0A015 and 3E62E6
 mill(
  k,
  [
   [-1914.64, 835.37, -1921.34, 827.07, 11.29, 31.12, 3, 5],
   [-1921.52, 827.21, -1935.74, 809.38, 11.48, 32.05, 7, 5, 0.5],
   [-1891.42, 825.19, -1914.64, 835.37, 11.29, 31.09, 7, 5],
   [-1944.85, 804.29, -1962.93, 781.62, 11.25, 36.75, 8, 6],
   [-1962.93, 781.62, -1965.99, 777.7, 15.3, 36.75, 2, 5]
  ],
  true
 );
 // Ridge and hips on the surveyed octagonal tower. The shell already
 // reaches 41.7 m here, so keep the finial above it.
 k.bar([-1934.33, 38.65, 801.93], [-1920.1, 38.65, 820.1], 0.16, 0x934331);
 for (const [x, z] of [
  [-1944.6, 810],
  [-1941.6, 813.4],
  [-1939.4, 813.5],
  [-1935.9, 810.5],
  [-1936, 808],
  [-1939, 804.5],
  [-1944.6, 807.5]
 ])
  k.bar([x, 37.45, z], [-1940.22, 41.74, 808.98], 0.105, 0x526369, 6);
 front(k, [-1940.64, 812.72], [-1943.95, 808.55], L => {
  for (const y of [20, 24.3, 28.6, 32.9]) {
   for (const x of [L * 0.3, L * 0.7]) {
    k.arch(x, y, 0.12, 1.36, 2.87);
    k.box([x, y + 1.32, 0.23], [0.08, 2.65, 0.1], cream);
    k.box([x, y + 1.94, 0.23], [1.36, 0.085, 0.1], cream);
   }
   k.box([L / 2, y - 0.2, 0.13], [L, 0.26, 0.48], stone);
  }
 });
 front(k, [-1891.42, 825.19], [-1914.64, 835.37], L => {
  k.box([L / 2, 29.11, 0.63], [11.62, 2.31, 0.32], 0x542b25);
  k.box([L / 2, 30.28, 0.65], [11.86, 0.14, 0.55], stone);
 });
 k.at([-1940.22, 0, 808.98], 0.65, () => {
  k.post([0, 37.68, 0], 1.48, 1.48, 3.48, iron, 8);
  for (let i = 0; i < 8; i++)
   k.at([0, 0, 0], (i * Math.PI) / 4, () => {
    k.box([0, 38.06, 1.45], [0.86, 1.97, 0.21], oak);
    for (let j = 0; j < 6; j++) k.box([0, 37.34 + j * 0.29, 1.59], [0.81, 0.096, 0.18], iron);
   });
  k.post([0, 40.4, 0], 2.16, 0.12, 2.76, 0x415851, 8);
  k.post([0, 42.04, 0], 0.077, 0.04, 1.14, iron);
 });
}
export function vallon(k: Kit) {
 mill(
  k,
  [
   [-1957.63, 815.87, -1943.94, 829.51, 12.72, 30.72, 6, 4],
   [-1981.33, 789.28, -1974.27, 799.56, 15.52, 33.75, 4, 4],
   [-1989.26, 775.58, -1984.99, 782.75, 15.52, 33.73, 3, 4]
  ],
  false
 );
 valley(k);
}
export function minaret(k: Kit) {
 // EF3566, circular stair and octagonal roof lantern.
 const gold = 0xdfa638;
 for (const [x, z, y, r] of [
  [-1916.59, 915.19, 35.12, 1.22],
  [-1919.59, 905.64, 33.24, 1.63]
 ]) {
  k.at([x, y, z], 0, () => {
   k.post([0, 0.59, 0], r, r, 1.64, cream, 16);
   k.post([0, -0.18, 0], r + 0.59, r + 0.59, 0.22, stone, 24);
   k.post([0, -0.52, 0], r - 0.08, r + 0.56, 0.49, cream, 24);
   for (let i = 0; i < 16; i++)
    k.at([0, 0, 0], (i * Math.PI) / 8, () => {
     k.box([0, 0.39, r + 0.48], [0.068, 1.02, 0.074], iron);
     k.box([0, 0.89, r + 0.48], [(r + 0.48) * 0.406, 0.079, 0.079], gold);
     k.add(new T.TorusGeometry(0.21, 0.027, 4, 12), [0, 0.39, r + 0.48], iron);
     if (i % 2 === 0) {
      k.arch(0, 0.06, r + 0.021, 0.58, 1.23, true, glass);
      k.box([0, 0.63, r + 0.11], [0.052, 1.16, 0.066], gold);
     }
    });
   const profile = [
    [0.91, 1.36],
    [1.13, 1.62],
    [1.14, 1.96],
    [1.03, 2.3],
    [0.73, 2.61],
    [0.28, 2.91],
    [0.04, 3.24]
   ];
   k.add(
    new T.LatheGeometry(
     profile.map(([u, v]) => new T.Vector2(u * r, v)),
     24
    ),
    [0, 0, 0],
    gold
   );
   k.post([0, 3.42, 0], 0.079, 0.04, 0.79, gold);
   k.add(new T.TorusGeometry(0.27, 0.063, 6, 16, Math.PI * 1.59).rotateZ(0.64), [0, 3.96, 0], gold);
  });
 }
 front(k, [-1909.93, 917.38], [-1914.85, 920.14], L => {
  k.box([L / 2, 29.15, 0.13], [L, 11.79, 0.55], cream);
  for (const y of [26.1, 30.22])
   for (let i = 0; i < 3; i++) {
    const x = (L * (i + 0.5)) / 3;
    k.arch(x, y, 0.48, 1.24, 2.97, true);
    k.box([x, y + 1.39, 0.57], [0.067, 2.76, 0.084], stone);
   }
  for (const y of [25.8, 29.41, 34.56]) k.box([L / 2, y, 0.42], [L + 0.17, 0.21, 0.78], stone);
 });
}
export function viaduc(k: Kit) {
 railWalk(k);
 // Railway alignment from the two mapped tracks, OSM 32030604 / 37214847.
 // Three masonry openings. Deck interpolated between the terrain approaches.
 front(k, [-1950.865, 732.85], [-2031.81, 785.575], L => {
  const deck = 46.7;
  const cross = new T.Shape();
  cross.moveTo(0, deck);
  cross.lineTo(0, 10);
  for (const x of [L / 2 - 25, L / 2, L / 2 + 25]) {
   cross.lineTo(x - 10.6, 10);
   cross.lineTo(x - 10.6, 32.3);
   cross.absarc(x, 32.3, 10.6, Math.PI, 0, true);
   cross.lineTo(x + 10.6, 10);
   for (const side of [-1, 1])
    for (let j = 0; j < 29; j++) {
     const t = ((j + 0.5) * Math.PI) / 29;
     k.add(
      new T.BoxGeometry(1.19, 1.04, 0.24).rotateZ(t - Math.PI / 2),
      [x + 11.12 * Math.cos(t), 32.3 + 11.12 * Math.sin(t), side * 4.23],
      j % 2 ? 0xc3b090 : 0xd4c4a8
     );
    }
  }
  cross.lineTo(L, 10);
  cross.lineTo(L, deck);
  cross.closePath();
  k.add(new T.ExtrudeGeometry(cross, {depth: 8.4, bevelEnabled: false, curveSegments: 24}), [0, 0, -4.2], 0x9a8972);
  for (const s of [-1, 1]) {
   k.box([L / 2, 46.43, s * 4.23], [L, 0.46, 0.79], stone);
   k.box([L / 2, 47.71, s * 4.25], [L, 0.077, 0.071], iron);
   for (let i = 0; i <= 64; i++) k.box([(i * L) / 64, 47.17, s * 4.25], [0.065, 1.1, 0.065], iron);
   for (const offset of [-0.72, 0.72]) k.box([L / 2, 46.91, s * 1.92 + offset], [L, 0.17, 0.116], iron);
  }
  for (let i = 0; i < 130; i++) k.box([((i + 0.5) * L) / 130, 46.76, 0], [0.23, 0.14, 6.84], oak);
 });
}
