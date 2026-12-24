import * as T from 'three';
import {type Kit, iron, cream, stone, oak, glass} from './shared/kit';
import {front, sash, cafe} from './shared/craft';
import {walk} from './shared/ground';

// Survey 0D193F, western theatre wall. The two street segments meet at the
// opening onto Rue Saint-Maurice. Leave the cross street and doorways clear.
export function concert(k: Kit) {
 const bronze = 0x414b47;
 for (const [a, b, c, d, w] of [
  [141, -162, 156, -118, 16.4],
  [164, -121, 174, -96, 10.45],
  [174, -96, 184, -84, 10.45]
 ]) {
  walk(
   k,
   [
    [a, b],
    [c, d]
   ],
   w,
   0xbcae99,
   0.37
  );
  const angle = Math.atan2(d - b, c - a);
  for (const side of [-1, 1]) {
   const dx = side * 2.14 * Math.sin(angle),
    dz = -side * 2.14 * Math.cos(angle);
   walk(
    k,
    [
     [a + dx, b + dz],
     [c + dx, d + dz]
    ],
    0.38,
    0x756f65,
    0.394
   );
  }
 }
 front(k, [178, -95.1], [167.8, -122.6], L => {
  const n = 9,
   spacing = L / n;
  k.box([L / 2, 11.22, 0.031], [L, 11.38, 0.22], 0xdec79e);
  for (const y of [10.25, 10.49, 15.75, 16.71, 17.02]) k.box([L / 2, y, 0.233], [L + 0.16, 0.167, 0.51], stone);
  for (let i = 0; i < 72; i++) k.box([(L * (i + 0.5)) / 72, 16.81, 0.406], [0.169, 0.231, 0.23], cream);
  for (let j = 0; j < n; j++) {
   const x = (j + 0.5) * spacing;
   const base = k.height(167.8 + (x * 10.2) / L, -122.6 + (x * 27.5) / L) + 0.334;
   const door = j === 1 || j === 4 || j === 7;
   const h = 10.11 - base;
   k.box([x, base + h / 2 - 0.31, 0.132], [spacing, h + 0.62, 0.095], 0xc4aa83);
   k.arch(x, base, 0.284, 2.171, h - 0.054, false, door ? oak : glass);
   const start = door ? base + 0.23 : base + 0.7;
   k.box([x, (start + 8.96) / 2, 0.331], [1.87, 8.96 - start, 0.07], glass, 'pane');
   k.box([x, (start + 8.96) / 2, 0.402], [0.082, 8.96 - start, 0.08], bronze);
   k.box([x, 8.98, 0.399], [2.12, 0.098, 0.086], bronze);
   for (let i = -2; i <= 2; i++) {
    const t = (i * Math.PI) / 6;
    k.bar([x, 8.98, 0.399], [x + 1.05 * Math.sin(t), 8.98 + 1.05 * Math.cos(t), 0.4], 0.025, bronze, 5);
   }
   if (door) {
    k.box([x, base + 0.053, 0.42], [2.24, 0.214, 0.76], stone);
    k.box([x, 9.41, 0.852], [2.55, 0.113, 1.24], bronze);
    // Framed double doors under the glass marquee.
    for (const side of [-1, 1]) {
     const u = x + side * 0.47;
     k.box([u, base + 0.48, 0.46], [0.89, 0.89, 0.11], oak);
     k.box([u, base + 0.49, 0.53], [0.69, 0.65, 0.056], 0x50372b);
     k.box([u, base + 0.95, 0.49], [0.89, 0.083, 0.12], bronze);
     k.box([x + side * 0.91, (base + 8.98) / 2, 0.47], [0.074, 8.98 - base, 0.11], bronze);
    }
    k.box([x, 9.34, 1.46], [2.59, 0.19, 0.11], 0x802e32);
    for (let i = -4; i <= 4; i++) k.post([x + i * 0.275, 9.22, 1.44], 0.044, 0.063, 0.085, 0xffdb99, 6, 'lamp');
    for (const d of [-1, 1]) {
     k.box([x + d * 0.124, base + 1.12, 0.461], [0.048, 0.41, 0.055], 0xc2a058);
     k.bar([x + d * 1.14, 9.42, 1.4], [x + d * 1.14, 10.13, 0.287], 0.026, iron);
    }
   } else k.box([x, start - 0.09, 0.41], [2.213, 0.198, 0.47], cream);
   if (!door) {
    for (const s of [-1, 1]) {
     k.box([x + s * 0.72, (start + 8.96) / 2, 0.41], [0.39, 8.96 - start, 0.06], 0x843b38);
     k.box([x + s * 0.72, start + 0.76, 0.46], [0.41, 0.084, 0.035], 0xcba456);
    }
   }
   sash(k, x, 12.92, 0.183, 1.48, 3.21);
   for (const s of [-1, 1]) {
    k.box([x + s * 0.91, 12.98, 0.36], [0.15, 3.44, 0.24], stone);
    k.box([x + s * 0.91, 11.28, 0.43], [0.26, 0.21, 0.33], cream);
   }
   k.box([x, 14.84, 0.316], [2.054, 0.195, 0.478], cream);
   for (const d of [-1, 1]) k.box([x + d * 0.691, 14.63, 0.351], [0.183, 0.32, 0.293], stone);
   if (j % 3 === 2) {
    k.box([x, 11.1, 0.412], [2.22, 0.193, 0.747], stone);
    k.box([x, 11.97, 0.767], [2.14, 0.082, 0.062], iron);
    for (let i = -6; i <= 6; i++) k.box([x + i * 0.169, 11.57, 0.766], [0.027, 0.838, 0.036], iron);
   }
  }
  for (const x of [0.179, L - 0.179]) k.bar([x, 5.89, 0.38], [x, 16.91, 0.38], 0.076, bronze);
  for (const j of [2, 4, 6]) {
   const x = j * spacing,
    base = k.height(167.8 + (x * 10.2) / L, -122.6 + (x * 27.5) / L);
   k.box([x, base + 1.98, 0.358], [0.927, 1.63, 0.113], bronze);
   k.box([x, base + 1.98, 0.429], [0.827, 1.51, 0.034], j === 2 ? 0x8f3840 : j === 4 ? 0x394a60 : 0xb6873f);
   k.add(new T.CircleGeometry(0.302, 24), [x, base + 2.19, 0.454], cream);
   for (let i = 0; i < 4; i++) k.box([x, base + 1.721 - i * 0.106, 0.46], [i === 3 ? 0.46 : 0.66, 0.04, 0.023], cream);
  }
 });
 for (const [x, z] of [
  [172.6, -100],
  [171.1, -104],
  [167.6, -113]
 ])
  cafe(k, x, z, 1.23, 0x873e39, 0.38);
 // Opposite front and west side of the upper street.
 for (const [a, b, c, d, top, n] of [
  [160.5, -114.9, 169.4, -93.9, 22.8, 7],
  [140.2, -134.6, 145.1, -119.4, 21.2, 5],
  [133.3, -155, 138.5, -139.5, 21.1, 5]
 ]) {
  front(k, [a, b], [c, d], L => {
   const h = k.height((a + c) / 2, (b + d) / 2) + 0.34;
   k.box([L / 2, (top + h) / 2 - 0.59, 0.018], [L, top - h + 1.18, 0.221], n === 7 ? 0xcfc7ad : 0xd7b693);
   for (const y of [h + 3.31, top - 0.48, top - 0.13]) k.box([L / 2, y, 0.192], [L, 0.162, 0.444], stone);
   for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) * L) / n;
    if (j === Math.floor(n / 2)) k.arch(x, h, 0.266, 1.86, 3.05, false, oak);
    else sash(k, x, h + 1.75, 0.171, 1.47, 2.12);
    const count = n === 7 ? 4 : 3;
    for (let f = 0; f < count; f++)
     sash(k, x, h + 3.35 + ((top - h - 3.74) * (f + 0.5)) / count, 0.178, 1.19, 1.937, j % 3 === 0 ? 0x526760 : 0);
   }
  });
 }
 for (const [x, z] of [
  [169.9, -98],
  [164, -114],
  [145, -131],
  [151, -123]
 ])
  k.lamp(x, k.height(x, z) + 0.37, z, 3.74);
}
