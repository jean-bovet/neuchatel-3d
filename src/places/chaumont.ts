import * as T from 'three';
import {randomSequence} from '../ground/planting';
import {type Kit, cream, glass, iron, oak, stone} from './shared/kit';
import {front, sash} from './shared/craft';
import {sidewalk} from './shared/ground';

const slate = 0x494c4c,
 green = 0x335348;

// The summit lies beyond the city grid, on the hill of funicularHill.ts. This
// curve follows its surveyed ground to 1.2 m on average, enough for the trees.
function summit(x: number, z: number) {
 const u = (x - 2250) / 50,
  v = (z + 3970) / 50;
 return 646.77 - 3.14 * u - 9.35 * v + 0.07 * u * u - 1.03 * u * v - 1.18 * v * v - 0.63 * u * v * v - 0.15 * v ** 3;
}
function firs(k: Kit, x: number, z: number, n: number) {
 for (let i = 0; i < n; i++) {
  const t = i * 2.4,
   r = 18 + k.random() * 43;
  const u = x + r * Math.cos(t),
   v = z + r * Math.sin(t);
  if (v > -3990 && Math.abs(u - 2227.5 - (v + 3989) * 0.0415) < 7) continue;
  if ((Math.abs(u - 2227) < 15 && v < -3965) || (Math.abs(u - 2276) < 10 && v < -3943)) continue;
  if (u > 2228 && u < 2278 && Math.abs(v + 3943 - (u - 2276) * 1.16) < 5) continue;
  const y = summit(u, v),
   h = 7 + 10 * k.random();
  k.post([u, y + h * 0.17 - 1, v], 0.25, 0.14, h * 0.45 + 2, oak, 6);
  for (let j = 0; j < 5; j++) {
   const r = h * (0.208 - 0.024 * j) * (0.83 + 0.3 * k.random());
   k.post(
    [u, y + h * (0.32 + 0.128 * j), v],
    r,
    0.04,
    h * 0.39,
    [0x254934, 0x365c40, 0x304f37, 0x45623d, 0x4b6941][j],
    7
   );
  }
 }
}
function gable(k: Kit, width: number, depth: number, y: number, rise: number) {
 const roof = new T.Shape();
 roof.moveTo(-width / 2, 0);
 roof.lineTo(width / 2, 0);
 roof.lineTo(0, rise);
 roof.closePath();
 k.add(new T.ExtrudeGeometry(roof, {depth, bevelEnabled: false}), [0, y, -depth / 2], oak);
 const pitch = Math.atan2(rise, width / 2);
 for (const s of [-1, 1]) {
  k.add(
   new T.BoxGeometry(Math.hypot(rise, width / 2) + 1.24, 0.29, depth + 1.65).rotateZ(-s * pitch),
   [(s * width) / 4, y + rise / 2, 0],
   slate
  );
  for (const side of [-1, 1])
   k.bar(
    [0, y + rise, side * (depth / 2 + 0.74)],
    [s * (width / 2 + 0.51), y - 0.24, side * (depth / 2 + 0.74)],
    0.14,
    oak,
    6
   );
 }
}
function station(k: Kit, upper: boolean) {
 k.box([0, -1.81, 0], [17.2, 3.61, 21.2], 0x887e6b);
 k.box([0, 3.51, 0], [15.8, 7.09, 18.8], upper ? 0xe2c283 : 0xe4d4af);
 gable(k, 15.8, 18.8, 7.02, 4.31);
 for (const side of [-1, 1]) {
  k.at([0, 0, side * 9.41], side > 0 ? 0 : Math.PI, () => {
   const track = upper === side > 0;
   for (const h of [0.37, 3.98, 6.89]) k.box([0, h, 0.13], [15.95, 0.26, 0.43], stone);
   for (const s of [-1, 1]) {
    for (const x of [3.61, 6.34]) {
     sash(k, s * x, 5.49, 0.083, 1.19, 1.79, green);
     if (!track && x < 4) {
      k.box([s * x, 1.51, 0.16], [2.06, 3, 0.21], oak);
      k.box([s * x, 1.94, 0.31], [1.59, 1.75, 0.069], glass);
      k.box([s * x, 1.49, 0.42], [0.086, 2.93, 0.1], cream);
     } else sash(k, s * x, 2.14, 0.123, 1.34, 2.09, green);
    }
    k.box([s * 7.52, 3.56, 0.15], [0.38, 6.9, 0.43], stone);
   }
   if (track) {
    k.box([0, 2.14, 0.41], [4.16, 4.39, 0.28], 0x202926);
    // The track reaches the upper station below its floor.
    if (upper) k.box([0, -1.7, 1.08], [4.16, 3.4, 0.28], 0x202926);
   } else sash(k, 0, 2, 0.19, 1.77, 2.16, green);
   k.box([0, 4.04, 1.21], [12.95, 0.23, 2.56], slate);
   k.box([0, 7.97, 0.19], [8.87, 1.18, 0.23], green);
   for (const s of [-1, 1]) k.post([s * 5.08, 1.96, 2.16], 0.104, 0.104, 4, oak, 8);
  });
  for (let i = -2; i <= 2; i++)
   k.at([side * 7.91, 0, i * 3.45], (side * Math.PI) / 2, () => {
    for (const h of [2.08, 5.36]) sash(k, 0, h, 0.1, 1.46, 1.97, green);
   });
 }
}

export function funichaumont(k: Kit) {
 firs(k, 2227, -3999, 49);
 k.at([2227, 656.6, -3999], 0, () => {
  station(k, true);
  k.box([0, -1.34, -12], [20, 2.64, 5.6], 0x908d80);
 });
}

// Open concrete lookout, 32 m platform and approximately 38 m overall.
// The footbridge landing follows the coarser local slope. City bulletin
// Vivre la Ville 12/2009, p. 12. Stair treads and trusses are illustrative.
export function tourchaumont(k: Kit) {
 firs(k, 2276, -3943, 76);
 k.at([2276, 640.1, -3943], 0, () => {
  const concrete = 0xc4bca8;
  k.post([0, -0.45, 0], 4.5, 4.12, 3.16, concrete, 12);
  for (let j = 0; j < 8; j++)
   k.at([0, 0, 0], (j * Math.PI) / 4, () => {
    k.bar([0, 0.1, 3.39], [0, 31.89, 2.53], 0.41, concrete, 8, 0.285);
    for (let f = 1; f <= 4; f++) {
     const y = f * 8,
      r = 3.4 - 0.027 * y;
     for (const s of [-1, 1]) k.bar([0, y - 1.89, r], [s * 0.83, y - 0.28, r - 0.26], 0.207, concrete, 6);
    }
   });
  for (const h of [8, 16, 24, 32]) {
   const r = 3.4 - 0.027 * h;
   k.add(new T.TorusGeometry(r, 0.27, 6, 24).rotateX(Math.PI / 2), [0, h - 0.29, 0], concrete);
  }
  k.post([0, 16, 0], 0.31, 0.25, 32, iron, 10);
  for (let i = 0; i < 160; i++)
   k.at([0, 0.2 * i, 0], (i * Math.PI) / 12, () => {
    k.box([1.19, 0, 0], [2.17, 0.13, 0.55], concrete);
    k.bar([2.21, 1, 0], [2.135, 1.2, -0.572], 0.04, iron, 5);
    if (i % 2 === 0) k.post([2.21, 0.46, 0], 0.041, 0.041, 1.09, iron, 5);
   });
  k.post([0, 31.87, 0], 3.27, 3.73, 0.45, concrete, 16);
  k.post([0, 32.47, 0], 3.65, 3.65, 0.84, concrete, 16);
  for (let j = 0; j < 16; j++)
   k.at([0, 0, 0], (j * Math.PI) / 8, () => {
    k.post([0, 33.76, 3.29], 0.083, 0.083, 2.65, iron, 6);
    k.box([0, 33.14, 3.59], [1.46, 0.079, 0.094], iron);
   });
  k.post([0, 35.13, 0], 4, 3.79, 0.32, green, 24);
  k.add(new T.SphereGeometry(3.77, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), [0, 35.26, 0], green, 'solid', [1, 0.53, 1]);
  k.post([0, 37.64, 0], 0.096, 0.037, 1.17, iron, 6);
  // Approach from the upper station.
  front(k, [-2, -2], [-40, -46], L => {
   for (let j = 0; j < 16; j++) {
    const w = L / 16,
     x = j * w,
     y = 10 + j * 0.4;
    k.box([x + w / 2, y, 0], [w + 0.04, 0.23, 1.96], 0x7d817c);
    for (const s of [-1, 1]) {
     const z = s * 0.95;
     k.bar([x, y, z], [x + w, y + 1.98, z], 0.074, iron, 5);
     k.bar([x, y + 1.59, z], [x + w, y + 0.4, z], 0.074, iron, 5);
     k.box([x + w / 2, y + 1.65, z], [w + 0.08, 0.13, 0.14], 0xd3a542);
    }
   }
  });
 });
}

export function coudre(k: Kit) {
 // Turned and placed as mapped, over the first metres of the track.
 k.at([2473.2, 85.3, -2020.5], 0.595, () => {
  station(k, false);
  k.box([0, -1.46, 13], [21, 2.88, 7.13], 0xb5b0a2);
  for (let j = 0; j < 10; j++) k.box([0, -0.14 - j * 0.178, 16.77 + j * 0.38], [12, 0.27, 0.58], stone);
  for (const s of [-1, 1]) {
   k.box([s * 8.2, 0.29, 15.86], [4.4, 0.61, 1.1], 0x776952);
   for (let j = -2; j <= 2; j++)
    k.add(new T.IcosahedronGeometry(0.67, 1), [s * 8.2 + j * 0.79, 0.86, 15.86], j % 2 ? 0x406140 : 0x608344, 'leaves');
  }
 });
 // Interpreted neighbourhood massing beside the lower station.
 for (const [x, z, yaw] of [
  [2438, -2019, 0.33],
  [2507, -2054, 0.31],
  [2511, -2014, 0.35],
  [2527, -2037, 0.31]
 ]) {
  k.at([x, k.height(x, z), z], yaw, () => {
   k.box([0, 2.81, 0], [13, 10, 12], 0xdfcba4);
   gable(k, 13, 12, 7.8, 3.35);
   for (const s of [-1, 1])
    k.at([0, 0, s * 6.02], s > 0 ? 0 : Math.PI, () => {
     for (const x of [-4, 0, 4]) for (const h of [2.46, 5.81]) sash(k, x, h, 0.04, 1.41, 2.11, green);
    });
  });
 }
 // Preserve the original three draws per planting site along the track.
 const layout = randomSequence(578070766);
 for (let i = 0; i < 24; i++) {
  const aside = (i % 2 ? 1 : -1) * (13 + layout() * 9),
   along = layout() * 54;
  layout();
  k.tree(2468.9 + aside - 0.69 * along, -2027 - along, 2.4, 2);
 }
}

// Ferme de Pierre-à-Bot, surveyed shell 2E74B4.
export function pierrebot(k: Kit) {
 const wall = [-1247.26, -1364.45, -1277.11, -1350.39];
 sidewalk(k, wall, 5.6, 0.32, 0xb5a991);
 front(k, [wall[0], wall[1]], [wall[2], wall[3]], L => {
  k.box([L / 2, 256.62, 0.11], [L, 5.73, 0.28], 0xede1c7);
  for (let i = 0; i < 9; i++) {
   const x = ((i + 0.5) * L) / 9;
   if (i === 3 || i === 4) {
    k.box([x, 256.8, 0.32], [L / 9, 4.67, 0.24], oak);
    for (let j = -4; j <= 4; j++) k.box([x + j * 0.39, 256.81, 0.47], [0.055, 4.58, 0.084], 0x573820);
    k.bar([x - 1.71, 254.69, 0.55], [x + 1.71, 258.84, 0.55], 0.083, iron);
   } else sash(k, x, 257.07, 0.27, 1.53, 2.23, green);
  }
  k.box([L / 2, 259.39, 0.42], [L + 0.6, 0.32, 1.33], oak);
 });
 front(k, [-1252.12, -1375.26], [-1247.26, -1364.45], L => {
  k.box([L / 2, 257.51, 0.09], [L, 6.19, 0.28], cream);
  for (let i = 0; i < 4; i++)
   for (const y of [256.16, 259.12]) sash(k, ((i + 0.5) * L) / 4, y, 0.25, 1.19, 1.83, green);
  for (let i = -7; i <= 7; i++) {
   const h = 4.63 - 0.51 * Math.abs(i);
   k.box([L / 2 + i * 0.74, 260.67 + h / 2, 0.16], [0.715, h, 0.19], i % 2 ? oak : 0x704329);
  }
 });
 for (const [x, z] of [
  [-1271, -1344],
  [-1244, -1362],
  [-1287, -1352]
 ])
  k.trees.push([x, z, 3.15]);
}
