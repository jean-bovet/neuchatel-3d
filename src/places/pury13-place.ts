import * as T from 'three';
import {type Kit, type Place, cream, stone, iron, glass} from './shared/kit';
import {front, sash} from './shared/craft';
import {sidewalk} from './shared/ground';

function arcade(k: Kit, x: number, r: number, base: number, spring: number, door: boolean) {
 const brass = 0xb68949;
 for (const s of [-1, 1]) {
  const u = x + s * (r + 0.12);
  k.box([u, (base + spring) / 2, 0.407], [0.24, spring - base, 0.285], stone);
  k.box([u, base + 0.17, 0.44], [0.344, 0.48, 0.46], 0x9d8869);
  k.box([u, spring - 0.08, 0.48], [0.41, 0.168, 0.54], cream);
  if (door) {
   k.box([x + s * 0.09, base + 1.12, 0.548], [0.044, 0.68, 0.104], brass);
   k.box([x + s * 0.32, base + 0.19, 0.51], [0.56, 0.24, 0.064], brass);
  }
 }
 k.box([x, spring - 0.16, 0.49], [2 * r, 0.055, 0.095], brass);
 k.box([x, base - 0.067, 0.48], [2 * r, 0.2, 0.96], stone);
 if (!door) {
  k.box([x, base + 0.32, 0.39], [2 * r, 0.54, 0.26], 0x405652);
  k.box([x, base + 0.63, 0.46], [2 * r, 0.12, 0.37], cream);
  for (let j = -1; j <= 1; j++) {
   const u = x + j * r * 0.65;
   k.box([u, base + 0.93, 0.46], [0.33, 0.52, 0.23], j ? 0x956544 : brass);
   k.box([u, base + 1.22, 0.46], [0.4, 0.065, 0.31], cream);
   k.post([u, base + 1.41, 0.46], 0.082, 0.137, 0.34, 0x587572, 8);
  }
 } else {
  k.box([x, base + 2.22, 0.53], [2 * r, 0.1, 0.23], iron);
  k.bar([x, spring + 0.66, 0.31], [x, spring + 0.66, 0.58], 0.026, iron);
  k.post([x, spring + 0.32, 0.58], 0.023, 0.023, 0.69, iron, 6);
  k.post([x, spring - 0.13, 0.58], 0.151, 0.193, 0.32, 0xffd999, 8, 'lamp');
 }
}

// Survey E71657 and 14B2FA. Interpreted bay depths and joinery from
// https://www.sdconstruction.ch/projet/neuchatel-place-pury-13/
export const place: Place = {draw: pury13};
function pury13(k: Kit) {
 for (const [a, b, c, d] of [
  [27.72, 105.56, 45.97, 104.21],
  [60.5, 103.11, 78.75, 101.77]
 ]) {
  sidewalk(k, [a, b, c, d], 2.26, 0.305, 0xb7aa94);
  front(k, [a, b], [c, d], L => {
   const w = L / 5;
   k.box([L / 2, 11.8, 0.01], [L, 14, 0.18], 0xcda767);
   for (let row = 0; row < 10; row++)
    k.box([L / 2, 5.64 + row * 0.47, 0.19], [L, 0.449, 0.21], row % 3 ? 0xd9b879 : 0xdfc38c);
   for (const [y, h, z] of [
    [5.48, 0.33, 0.48],
    [10.12, 0.23, 0.56],
    [10.43, 0.26, 0.79],
    [17.82, 0.24, 0.58],
    [18.31, 0.53, 0.63],
    [18.7, 0.23, 0.83],
    [18.94, 0.14, 0.88]
   ])
    k.box([L / 2, y, z / 2], [L + 0.16, h, z], y > 18.9 ? iron : stone);
   for (let i = 0; i < 5; i++) {
    const edge = i === 0 || i === 4,
     x = w * (i + 0.5),
     z = edge ? 0.44 : 0.12,
     r = edge ? 0.96 : 1.37;
    if (edge) k.box([x, 14.18, 0.23], [w, 7.29, 0.39], 0xe4c283);
    k.arch(x, 5.52, 0.33, 2 * r, 4.26, false, glass);
    const spring = 9.78 - r;
    const grade = k.height(c + ((a - c) * x) / L, d + ((b - d) * x) / L) + 0.305;
    arcade(k, x, r, grade, spring, i === 2 || edge);
    for (const dx of [-0.62, 0, 0.62]) k.box([x + dx, spring / 2 + 2.75, 0.45], [0.064, spring - 5.5, 0.08], iron);
    k.box([x, spring, 0.45], [2 * r, 0.11, 0.096], iron);
    for (let j = 1; j < 6; j++) {
     const t = (j * Math.PI) / 6;
     k.bar([x, spring, 0.45], [x + r * Math.cos(t), spring + r * Math.sin(t), 0.45], 0.026, iron, 5);
    }
    for (let j = 0; j < 13; j++) {
     const t = ((j + 0.5) * Math.PI) / 13;
     k.add(
      new T.BoxGeometry(0.243 * (r + 0.08), j === 6 ? 0.35 : 0.24, 0.24).rotateZ(t - Math.PI / 2),
      [x + (r + 0.11) * Math.cos(t), spring + (r + 0.11) * Math.sin(t), 0.41],
      j === 6 ? cream : stone
     );
    }
    sash(k, x, 12.61, z, 1.64, 2.87);
    sash(k, x, 16.15, z, 1.59, 1.75);
    k.box([x, 14.36, z + 0.17], [2.13, 0.19, 0.44], cream);
   }
   for (const x of [2 * w, 3 * w]) {
    k.post([x, 14.17, 0.72], 0.39, 0.31, 6.68, 0xe7ca90, 16);
    for (const [y, r] of [
     [10.72, 0.5],
     [10.95, 0.44],
     [17.31, 0.41],
     [17.5, 0.51]
    ])
     k.post([x, y, 0.72], r, r + 0.03, 0.18, cream, 16);
    k.box([x, 17.66, 0.72], [1.08, 0.18, 1.08], stone);
   }
   for (const y of [10.58, 17.86]) k.box([L / 2, y, 0.69], [3 * w + 0.28, 0.2, 1.16], stone);
   k.box([L / 2, 11.48, 1.03], [3 * w, 0.16, 0.31], cream);
   for (let j = 0; j < 36; j++) {
    const x = w * (1 + (j + 0.5) / 12);
    k.post([x, 11.04, 1.03], 0.11, 0.064, 0.78, cream, 6);
    k.post([x, 10.95, 1.03], 0.113, 0.133, 0.19, stone, 6);
   }
  });
 }
 for (const [a, b, c, d] of [
  [45.99, 104.21, 47.08, 119.47],
  [61.67, 119.03, 60.5, 103.11]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, 11.85, 0.01], [L, 14, 0.21], 0xe2bf83);
   for (const y of [10.28, 14.38, 18.43, 18.76]) k.box([L / 2, y, 0.19], [L, 0.21, 0.59], stone);
   for (let j = 0; j < 5; j++) {
    const x = ((j + 0.5) * L) / 5;
    k.arch(x, 5.52, 0.2, 2.32, 4.16);
    k.box([x, 7.04, 0.31], [0.08, 3, 0.11], iron);
    k.box([x, 8.52, 0.31], [2.31, 0.1, 0.11], iron);
    for (const y of [12.42, 16.23]) sash(k, x, y, 0.14, 1.26, y < 14 ? 2.53 : 1.87, 0x536359);
   }
  });
 }
}
