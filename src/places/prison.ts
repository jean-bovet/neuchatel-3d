import * as T from 'three';
import {type Kit, cream, iron, stone, glass, oak} from './shared/kit';
import {front, basin, terraceFront, sash} from './shared/craft';
import {fountainWater} from './shared/fountain';
import {banner} from './shared/flags';
import {strip} from './shared/ground';

export function prison(k: Kit) {
 k.post([-209.1, 62.31, -82.31], 0.079, 0.043, 8.56, iron, 8);
 // Top four wall charts of the tower. The two original slits on each side remain exposed.
 for (const [a, b, c, d] of [
  [-213, -78.4, -212.3, -85.5],
  [-212.3, -85.5, -206.1, -86.4],
  [-206.1, -86.4, -205.2, -79.4],
  [-205.2, -79.4, -213, -78.4]
 ]) {
  front(k, [a, b], [c, d], L => {
   for (const h of [41.6, 49.1, 56.74, 57.48]) k.box([L / 2, h, 0.056], [L, 0.17, 0.26], 0xbfae90);
   for (const s of [-1, 1]) {
    for (let i = 0; i < 32; i++)
     k.box(
      [L / 2 + s * (L / 2 - 0.29), 40.23 + i * 0.518, 0.034],
      [i % 2 ? 0.51 : 0.92, 0.459, 0.15],
      i % 3 ? 0xc2b599 : 0xb7a98e
     );
    for (const h of [43, 50]) k.box([L / 2 + s * 0.33, h + 0.59, 0.08], [0.158, 1.42, 0.24], cream);
   }
   for (let j = 0; j < 4; j++) {
    const x = 0.5 + (j * (L - 1)) / 3;
    k.box([x, 58.61, -0.12], [1.12, 1.18, 0.71], 0x9c8b6f);
    k.box([x, 59.19, -0.12], [1.19, 0.139, 0.79], stone);
    for (const s of [-1, 1])
     k.add(new T.BoxGeometry(0.76, 0.12, 0.89).rotateZ(s * 0.45), [x - s * 0.315, 59.39, -0.12], 0x6d6352);
   }
   for (let i = 0.48; i < L; i += 1.17) {
    k.box([i, 57.07, 0.2], [0.32, 0.56, 0.47], stone);
    k.box([i, 58.55, -0.37], [0.047, 1.12, 0.057], iron);
   }
   for (const h of [58.45, 58.98]) k.box([L / 2, h, -0.37], [L, 0.049, 0.054], iron);
   k.fine(d => {
    for (let row = 0; row < 34; row++) {
     for (let x = 0.69; x < L - 0.71; ) {
      const w = Math.min(0.34 + d.random() * 0.66, L - 0.67 - x);
      if (Math.abs(x + w / 2 - L / 2) > 0.79)
       d.box(
        [x + w / 2, 40.69 + row * 0.47, 0.025],
        [w - 0.025, 0.426, 0.089 + d.random() * 0.11],
        [0x948873, 0x978b79, 0xb3a790, 0x8c8377][Math.floor(d.random() * 4)]
       );
      x += w;
     }
    }
   });
  });
 }
 // South gable of the former prison, above the smaller houses.
 front(k, [-195.8, -61.61], [-210.07, -57.03], L => {
  k.box([L / 2, 35, 0.06], [L, 16.54, 0.27], 0xd7b477);
  for (const h of [27.32, 43.23]) k.box([L / 2, h, 0.26], [L + 0.15, 0.24, 0.64], stone);
  for (const x of [0.37, L - 0.37]) k.box([x, 35.21, 0.24], [0.69, 16, 0.36], stone);
  for (let i = 0; i < 4; i++)
   for (let j = 0; j < 4; j++) {
    const x = 2.01 + (i * (L - 4.02)) / 3,
     y = 29.37 + j * 3.81;
    k.box([x, y, 0.24], [1.22, 1.67, 0.26], stone);
    k.box([x, y, 0.39], [0.87, 1.18, 0.08], 0x332d22);
    for (const dx of [-0.24, 0, 0.24]) k.box([x + dx, y, 0.47], [0.056, 1.18, 0.06], iron);
   }
  const face = new T.Shape([new T.Vector2(0, 0), new T.Vector2(L, 0), new T.Vector2(L / 2, 4.62)]);
  k.add(new T.ShapeGeometry(face), [0, 43.16, 0.28], 0xe2c796);
  for (const x of [0, L]) k.bar([x, 43.21, 0.4], [L / 2, 47.85, 0.4], 0.173, 0x594638);
  k.add(new T.CircleGeometry(1.41, 24, 0, Math.PI), [L / 2, 43.53, 0.44], glass);
  k.add(new T.TorusGeometry(1.45, 0.144, 6, 24, Math.PI), [L / 2, 43.53, 0.51], stone);
 });
 front(k, [-213.9, -62.7], [-232.9, -62.8], L => {
  for (let i = 0; i < 6; i++) {
   const x = (L * (i + 0.5)) / 6;
   for (const y of [25.1, 29.08, 33.06, 37.04]) {
    k.box([x, y, 0.07], [1.15, 1.74, 0.25], 0xb19772);
    k.box([x, y, 0.21], [0.9, 1.46, 0.09], glass, k.random() < 0.22 ? 'pane' : 'solid');
    for (const dx of [-0.27, 0, 0.27]) k.box([x + dx, y, 0.29], [0.04, 1.49, 0.04], iron);
    k.box([x, y - 0.84, 0.2], [1.39, 0.15, 0.38], cream);
   }
  }
  k.box([L / 2, 39.39, 0.12], [L, 0.34, 0.56], stone);
 });
 for (const [x, z] of [
  [-236, -77],
  [-235, -66],
  [-234, -57],
  [-226, -56]
 ])
  k.lamp(x, k.height(x, z) + 0.13, z, 4.2);
}

// Interpreted polychrome sculpture above the existing fountain capitals.
// Swiss inventory KGS 04079 (winged shield bearer) and 04081 (Justice).
function griffin(k: Kit) {
 const gold = 0xd6a244,
  wing = 0x397168;
 k.add(new T.SphereGeometry(0.36, 10, 8).scale(0.91, 1.36, 1), [0, 4.05, -0.08], gold);
 k.bar([0, 4.19, 0], [0, 4.77, 0.11], 0.24, gold, 9, 0.16);
 k.add(new T.SphereGeometry(0.228, 10, 7), [0, 4.81, 0.15], gold);
 k.bar([0, 4.82, 0.27], [0, 4.74, 0.59], 0.119, 0xb87823, 6, 0.025);
 k.bar([0, 4.76, 0.56], [0, 4.66, 0.54], 0.047, 0xb87823, 6, 0.01);
 k.add(new T.SphereGeometry(0.36, 10, 7).scale(0.9, 1.19, 0.29), [0, 4.01, 0.38], 0xa22b24);
 for (const s of [-1, 1]) {
  k.bar([s * 0.12, 4.94, 0.12], [s * 0.18, 5.16, 0.06], 0.075, gold, 6, 0.013);
  k.post([s * 0.139, 4.85, 0.316], 0.036, 0.036, 0.056, iron, 6);
  k.bar([s * 0.21, 4.25, 0], [s * 0.3, 4.15, 0.4], 0.083, gold);
  k.bar([s * 0.21, 3.98, -0.09], [s * 0.28, 3.58, 0.17], 0.11, gold);
  k.bar([s * 0.25, 3.59, 0.13], [s * 0.25, 3.59, 0.31], 0.088, gold);
  for (let i = 0; i < 8; i++) {
   const u = i / 7;
   k.bar(
    [s * 0.18, 4.08 + 0.33 * u, -0.11],
    [s * (0.88 - 0.36 * u), 4.41 + 0.94 * u, -0.36],
    0.106,
    i % 2 ? wing : 0x4f897e,
    6,
    0.025
   );
  }
  k.bar([s * 0.21, 4.37, -0.11], [s * 0.52, 5.35, -0.36], 0.044, gold);
  k.bar([0, 4.04, 0.49], [s * 0.19, 4.18, 0.47], 0.044, iron, 5, 0.073);
 }
 k.bar([0, 3.84, 0.483], [0, 4.21, 0.49], 0.058, iron);
}

function ladyJustice(k: Kit) {
 const gold = 0xe8b548,
  blue = 0x315780;
 k.post([0, 4.05, 0], 0.4, 0.16, 0.93, blue);
 for (let i = 0; i < 12; i++)
  k.at([0, 0, 0], (i * Math.PI) / 6, () => {
   k.bar([0, 3.64, 0.365], [0, 4.48, 0.155], 0.049, i % 3 ? 0x496c93 : gold, 5, 0.016);
  });
 k.post([0, 4.68, 0], 0.17, 0.253, 0.42, 0x9d3430);
 k.post([0, 4.51, 0], 0.19, 0.19, 0.082, gold);
 k.add(new T.SphereGeometry(0.18, 10, 8), [0, 5.09, 0], 0xe7bf91);
 k.post([0, 5.1, 0], 0.185, 0.185, 0.055, cream);
 k.post([0, 5.26, 0], 0.17, 0.215, 0.147, gold);
 for (const s of [-1, 1]) {
  k.bar([s * 0.19, 4.81, 0], [s * 0.39, 4.62, 0.09], 0.103, blue);
  k.bar([s * 0.39, 4.62, 0.09], [s * 0.62, 4.98, 0.22], 0.071, cream);
 }
 k.bar([-0.62, 4.84, 0.22], [-0.62, 5.18, 0.22], 0.036, gold);
 k.bar([-0.79, 5.13, 0.22], [-0.45, 5.13, 0.22], 0.035, gold);
 k.bar([-0.62, 5.16, 0.22], [-0.62, 6.07, 0.22], 0.066, 0xe0e3da, 4, 0.008);
 k.bar([0.62, 4.98, 0.22], [0.72, 5.26, 0.24], 0.021, gold);
 k.bar([0.32, 5.19, 0.24], [1.12, 5.19, 0.24], 0.02, gold);
 for (const x of [0.34, 1.1]) {
  for (const s of [-1, 1]) k.bar([x, 5.19, 0.24], [x + s * 0.156, 4.76, 0.24], 0.011, gold, 4);
  k.post([x, 4.73, 0.24], 0.059, 0.18, 0.092, gold, 10);
 }
}

export function banneret(k: Kit) {
 // Survey fronts 99AC0B and E0CEBB. The coloured shutters and the stone
 // profile are interpreted from the old town reference across the fountain.
 front(k, [-22, -134.8], [-19.6, -127.8], L => {
  const middle = L / 2;
  k.box([middle, 14.53, 0.041], [L, 13.85, 0.108], 0xd9b478);
  k.box([middle, 8.81, 0.125], [L, 2.34, 0.21], 0xa48d71);
  for (let row = 0; row < 27; row++) {
   const y = 9.32 + row * 0.448;
   for (let x = row % 2 ? -0.52 : 0; x < L; x += 1.07) {
    const a = Math.max(0, x),
     b = Math.min(L, x + 1.07);
    if (b - a > 0.05) k.box([(a + b) / 2, y, 0.105], [b - a - 0.015, 0.438, 0.052], row % 3 ? 0xdfbd83 : 0xdab57b);
   }
  }
  for (const y of [10.08, 13.55, 17.13, 20.98]) {
   k.box([middle, y, 0.212], [L, 0.128, 0.29], stone);
   k.box([middle, y + 0.12, 0.193], [L, 0.083, 0.22], cream);
  }
  for (const x of [1.09, middle, L - 1.09]) {
   for (const y of [14.86, 18.56]) {
    sash(k, x, y, 0.14, 1.38, 2.14);
    k.box([x, y + 0.29, 0.368], [1.5, 0.126, 0.115], stone);
    k.box([x, y + 1.17, 0.27], [1.97, 0.166, 0.36], stone);
    if (y < 16) {
     for (const d of [-1, 1]) k.bar([x + d, 16.14, 0.41], [x, 16.73, 0.41], 0.081, stone);
     k.add(new T.CylinderGeometry(0.186, 0.186, 0.065, 12).rotateX(Math.PI / 2), [x, 16.34, 0.29], stone);
    }
   }
   k.arch(x, 11.06, 0.245, 1.68, 2.31, false, x === middle ? oak : glass);
   for (const dx of [-0.74, 0, 0.74]) k.box([x + dx, 11.8, 0.302], [0.072, 1.48, 0.11], oak);
   k.box([x, 12.53, 0.315], [1.59, 0.089, 0.16], oak);
   k.box([x, 11.055, 0.285], [1.91, 0.12, 0.43], cream);
  }
 });
 // The surveyed lower volume projects two metres into the square.
 front(k, [-20, -135.4], [-18, -130], L => {
  k.box([L / 2, 10.96, 0.014], [L, 0.18, 0.395], cream);
  k.box([L / 2, 10.8, 0.04], [L, 0.139, 0.24], stone);
  for (const y of [11.36, 11.94]) k.box([L / 2, y, 0.014], [L, 0.052, 0.063], iron);
  for (let x = 0.055; x < L; x += 0.146) k.box([x, 11.49, 0.014], [0.023, 0.91, 0.026], iron);
  for (let x = 0.13; x < L; x += 1.4) k.post([x, 11.49, 0.014], 0.047, 0.039, 1, iron);
 });
 front(k, [-18, -130], [-20.2, -126.9], L => {
  k.box([L / 2, 10.96, 0.014], [L, 0.18, 0.395], cream);
  k.box([L / 2, 11.94, 0.014], [L, 0.052, 0.063], iron);
  for (let x = 0.06; x < L; x += 0.145) k.box([x, 11.49, 0.014], [0.023, 0.91, 0.026], iron);
 });
 front(k, [-21.2, -122.6], [-11.1, -125.7], L => {
  k.box([L / 2, 15.31, 0.066], [L, 14.27, 0.159], 0xf0d394);
  for (const y of [12.43, 22.13]) k.box([L / 2, y, 0.22], [L, 0.23, 0.34], stone);
  for (let j = 0; j < 4; j++) {
   const x = ((j + 0.5) * L) / 4;
   for (const y of [13.97, 17.16, 20.34]) {
    sash(k, x, y, 0.163, 1.01, 1.83, 0xc28269);
    k.box([x, y + 1.078, 0.325], [1.52, 0.15, 0.37], stone);
    k.box([x, y + 1.18, 0.3], [1.69, 0.085, 0.44], stone);
   }
   k.box([x, 10.19, 0.193], [L / 4 - 0.21, 4.11, 0.165], oak);
   k.box([x, 10.71, 0.297], [L / 4 - 0.477, 2.69, 0.091], glass, j % 2 ? 'solid' : 'pane');
   k.box([x, 10.71, 0.36], [0.069, 2.69, 0.095], cream);
   k.add(new T.BoxGeometry(L / 4 - 0.04, 0.08, 1.37).rotateX(0.33), [x, 11.97, 0.94], 0x853344);
   k.box([x, 11.67, 1.56], [L / 4 - 0.044, 0.16, 0.077], 0x80313d);
  }
 });
 terraceFront(k, [-17, -142.8], [-27.8, -138], 24.98, 0xd5aa7b, 0x375946);
 terraceFront(k, [-31.2, -131.5], [-22.6, -134.6], 22.71, 0xe1ceb2, 0x7e3b34);
 terraceFront(k, [-2.4, -144.7], [-11.3, -143.2], 21.89, 0xe9d3b2, 0x394d55);
 strip(k, [-32, -131], [4, -141], 10, 0xb6a691, 0.29);
 strip(k, [-20, -117], [-10, -143], 11, 0xafa08d, 0.32);
 strip(k, [-18, -129], [-6, -131], 8, 0xb6a691, 0.285);
 for (const x of [-19.62, -17.49]) {
  const z = -124.66 - (x + 20) * 0.31,
   h = k.height(x, z) + 0.34;
  k.post([x, h + 0.37, z], 0.071, 0.052, 0.76, iron);
  k.post([x, h + 0.77, z], 0.415, 0.415, 0.066, cream, 16);
  for (const s of [-1, 1]) {
   k.at([x + s * 0.639, h, z - s * 0.206], 0.3, () => {
    k.box([0, 0.424, 0], [0.442, 0.049, 0.447], oak);
    for (const side of [-1, 1]) {
     k.bar([s * 0.19, 0, 0.178 * side], [s * 0.233, 0.86, 0.178 * side], 0.022, iron);
     k.bar([-s * 0.19, 0, 0.178 * side], [-s * 0.19, 0.43, 0.178 * side], 0.022, iron);
    }
    k.box([s * 0.224, 0.76, 0], [0.05, 0.165, 0.423], oak);
   });
  }
 }
 for (const [x, z] of [
  [-14.3, -134.3],
  [45.4, -162.4],
  [95.2, -81.4],
  [-83.6, -136.7]
 ]) {
  const y = k.height(x, z) + 0.29,
   gold = 0xd1a441,
   red = 0x99271e;
  const flag = x === -14.3;
  k.post([x, y - 0.42, z], flag ? 2.08 : 1.69, flag ? 2.08 : 1.69, 0.94, stone, 8);
  const radius = flag ? 1.86 : 1.48;
  basin(k, x, z, y, radius, 8);
  k.details.push(
   fountainWater({
    origin: [x, y + 0.715, z],
    radius: radius - 0.124,
    sides: 8,
    count: 2,
    yaw: 1.27,
    start: 0.684,
    reach: 1.12,
    height: 0.885,
    lift: 0.34,
    thickness: 0.034
   })
  );
  // Vertical stone panels and individual coping blocks follow the octagon.
  for (let i = 0; i < 8; i++)
   k.at([x, y, z], ((i + 0.5) * Math.PI) / 4, () => {
    const width = 2 * radius * Math.sin(Math.PI / 8),
     face = radius * Math.cos(Math.PI / 8);
    k.box([0, 0.353, face + 0.013], [width - 0.039, 0.362, 0.081], i % 2 ? 0xb89f76 : 0xc4ad85);
    k.box([0, 0.339, face + 0.061], [width - 0.208, 0.235, 0.032], 0xa28b66);
    k.box([0, 0.339, face + 0.082], [width - 0.26, 0.188, 0.025], 0xbca584);
    k.box([0, 0.177, face + 0.017], [width + 0.054, 0.068, 0.158], stone);
    const inner = face - 0.138,
     outer = face + 0.104,
     t = Math.tan(Math.PI / 8);
    const block = new T.Shape();
    block.moveTo(-inner * t + 0.009, -inner);
    block.lineTo(inner * t - 0.009, -inner);
    block.lineTo(outer * t - 0.009, -outer);
    block.lineTo(-outer * t + 0.009, -outer);
    block.closePath();
    k.add(
     new T.ExtrudeGeometry(block, {depth: 0.137, bevelSegments: 1, bevelThickness: 0.014, bevelSize: 0.005}).rotateX(
      -Math.PI / 2
     ),
     [0, 0.641, 0],
     i % 2 ? 0xe3cda3 : 0xead7af
    );
   });
  k.post([x, y + 0.807, z], 0.46, 0.438, 0.182, 0xbca478, 12);
  k.post([x, y + 0.736, z], 0.488, 0.482, 0.038, 0x59726a, 12);
  k.at([x, y, z], 1.27, () => {
   k.post([0, 2.07, 0], 0.27, 0.194, 2.92, stone, 12);
   for (const [h, r, c] of [
    [0.95, 0.48, stone],
    [1.13, 0.38, gold],
    [1.34, 0.29, red],
    [2.97, 0.24, red],
    [3.11, 0.29, gold],
    [3.27, 0.41, 0x307264],
    [3.49, 0.51, gold]
   ]) {
    k.post([0, h, 0], r, r + 0.026, 0.157, c, 10);
   }
   for (const s of [-1, 1]) {
    k.bar([0, 1.6, 0], [s * 0.64, 1.6, 0], 0.064, iron);
    for (const d of [0.312, 0.549, 0.666]) k.bar([s * (d - 0.026), 1.6, 0], [s * (d + 0.026), 1.6, 0], 0.089, gold, 12);
    k.bar([s * 0.3, 1.298, 0], [s * 0.545, 1.56, 0], 0.022, iron);
    k.add(new T.TorusGeometry(0.092, 0.017, 6, 16), [s * 0.408, 1.485, 0], gold);
   }
   if (x === 45.4) return ladyJustice(k);
   if (x === -83.6) return griffin(k);
   if (x === 95.2) {
    k.add(new T.SphereGeometry(0.45, 12, 8).scale(0.83, 1.42, 0.72), [0, 4.08, 0], gold);
    k.add(new T.IcosahedronGeometry(0.42, 1), [0, 4.76, 0.08], 0x9e7126);
    k.add(new T.SphereGeometry(0.26, 12, 8), [0, 4.78, 0.32], gold);
    k.add(new T.SphereGeometry(0.137, 8, 6), [0, 4.67, 0.54], stone);
    for (const s of [-1, 1]) {
     k.bar([s * 0.26, 4.27, 0.13], [s * 0.24, 3.67, 0.34], 0.111, gold);
     k.add(new T.SphereGeometry(0.108, 8, 6), [s * 0.21, 5.04, 0.23], gold);
     k.add(new T.SphereGeometry(0.034, 8, 6), [s * 0.101, 4.83, 0.549], iron);
    }
    return;
   }
   for (const s of [-1, 1]) {
    k.bar([s * 0.16, 3.55, 0], [s * 0.112, 4.24, 0], 0.095, s < 0 ? red : 0x307565);
    k.bar([s * 0.19, 4.68, 0], [s * 0.36, 4.32, 0.12], 0.088, gold);
   }
   k.post([0, 4.43, 0], 0.2, 0.262, 0.54, flag ? 0x92a4aa : stone);
   k.add(new T.SphereGeometry(0.158, 12, 8), [0, 4.9, 0], stone);
   k.post([0, 5.03, 0], 0.21, 0.13, 0.119, gold);
   if (flag) {
    // Gilded leaf capital, painted flutes and the small red escutcheon.
    for (let i = 0; i < 12; i++)
     k.at([0, 0, 0], (i * Math.PI) / 6, () => {
      k.bar([0, 1.42, 0.26], [0, 2.94, 0.216], 0.035, i % 2 ? red : gold);
      k.add(new T.SphereGeometry(0.075, 7, 5).scale(1, 2.25, 1).rotateX(0.38), [0, 3.306, 0.389], gold);
     });
    k.post([0, 3.645, 0], 0.417, 0.46, 0.132, red);
    k.post([0, 4.18, 0], 0.24, 0.2, 0.138, 0x216453);
    k.post([0, 4.66, 0], 0.277, 0.21, 0.066, gold);
    k.add(new T.SphereGeometry(0.175, 10, 7).scale(1, 0.772, 1), [0, 5.032, 0], 0x555862);
    k.add(new T.SphereGeometry(0.146, 10, 7).scale(1, 1.53, 0.79), [-0.25, 3.996, 0.19], gold);
    k.add(new T.IcosahedronGeometry(0.154, 1), [-0.25, 4.183, 0.22], gold);
    k.box([-0.22, 3.827, 0.32], [0.331, 0.355, 0.079], red);
    k.box([-0.22, 3.827, 0.363], [0.228, 0.057, 0.03], cream);
    k.box([-0.22, 3.827, 0.363], [0.057, 0.235, 0.03], cream);
    k.bar([0.44, 3.55, 0.14], [0.44, 6.2, 0.14], 0.029, gold);
    k.add(new T.SphereGeometry(0.058, 10, 7), [0.44, 6.22, 0.14], gold);
    k.attach(banner(1.06, 0.68, false), [0.44, 5.78, 0.14]);
   }
  });
 }
 k.lamp(-17, k.height(-17, -141) + 0.27, -141, 3.89);
}
