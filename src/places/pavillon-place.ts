import * as T from 'three';
import {type Kit, type Place, type XY, iron, glass, stone, cream} from './shared/kit';
import {front, sash, terraceFront, cafe} from './shared/craft';
import {strip} from './shared/ground';

const metal = 0x405954,
 trim = 0x9ba88a;
function glazing(k: Kit, points: XY[], top: number, colour: number) {
 for (let i = 1; i < points.length; i++)
  front(k, points[i], points[i - 1], L => {
   const n = Math.max(1, Math.round(L / 1.17)),
    base = 5.53;
   k.box([L / 2, (base + top) / 2 - 0.17, 0.111], [L + 0.12, top - base + 0.34, 0.23], colour);
   for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) * L) / n;
    k.box([x, 7.03, 0.24], [L / n - 0.103, 2.16, 0.086], glass, (i + j) % 4 ? 'solid' : 'pane');
    k.box([x, 7.77, 0.305], [L / n, 0.073, 0.08], trim);
    k.box([(j * L) / n, 7.02, 0.29], [0.082, 2.6, 0.17], colour);
   }
   k.box([L / 2, 8.26, 0.328], [L + 0.13, 0.21, 0.36], trim);
   k.box([L / 2, 5.84, 0.23], [L + 0.03, 0.18, 0.24], stone);
  });
}
export const place: Place = {draw: pavillon};
function pavillon(k: Kit) {
 // The canopy overhang is wider than the enclosed waiting room.
 const kiosk: XY[] = [
  [51.4, 22.4],
  [52.2, 29.7],
  [52.8, 30.8],
  [53.6, 31.4],
  [54.7, 31.6],
  [57.9, 31],
  [58.9, 30.1],
  [59.5, 28.4],
  [57.6, 21.4],
  [56.9, 20.3],
  [55.7, 19.8],
  [52.6, 20.4],
  [51.4, 22.4]
 ];
 glazing(k, kiosk, 8.44, metal);
 const rim: XY[] = [
  [49.82, 19.8],
  [49.26, 21.99],
  [50.15, 30.4],
  [50.81, 31.96],
  [52.35, 33.4],
  [53.13, 33.75],
  [53.96, 33.94],
  [58.52, 33.17],
  [60, 32.48],
  [61.12, 31.28],
  [61.76, 28.92],
  [60.12, 20.33],
  [59.5, 18.95],
  [58.03, 17.76],
  [56.55, 17.45],
  [51.54, 18.33],
  [49.82, 19.8]
 ];
 for (let i = 1; i < rim.length; i++)
  front(k, rim[i], rim[i - 1], L => {
   k.box([L / 2, 8.493, 0], [L + 0.067, 0.209, 0.14], metal);
   k.box([L / 2, 8.365, -0.18], [L, 0.052, 0.095], cream, 'lamp');
  });
 for (const [a, b, c, d] of [
  [52.8, 29.8, 51.9, 22.1],
  [56.9, 21, 59, 28.6],
  [57.7, 30.5, 54.6, 31.1],
  [52.6, 20.9, 54.8, 20.5]
 ]) {
  front(k, [a, b], [c, d], L => {
   const n = Math.round(L / 0.9);
   for (let j = 0; j < n; j++) k.box([((j + 0.5) * L) / n, 9.18, 0.101], [L / n - 0.102, 0.852, 0.17], glass, 'pane');
   for (const h of [8.67, 9.73]) k.box([L / 2, h, 0.14], [L, 0.132, 0.25], metal);
  });
 }
 for (const [x, z, a] of [
  [53.2, 32.4, -0.2],
  [60.1, 26.3, 1.31],
  [51.04, 26, -1.71]
 ])
  k.bench(x, k.height(x, z) + 0.24, z, a);
 front(k, [57.9, 31], [54.7, 31.6], L => {
  for (const x of [L * 0.31, L * 0.69]) {
   k.box([x, 7.06, 0.378], [1.12, 1.51, 0.083], trim);
   k.box([x, 7.06, 0.441], [0.99, 1.36, 0.07], cream);
   for (let i = 0; i < 7; i++)
    k.box([x, 7.62 - i * 0.18, 0.486], [0.87, i === 0 ? 0.12 : 0.033, 0.012], i === 0 ? metal : iron);
  }
 });
 glazing(
  k,
  [
   [19.27, 26.67],
   [30.83, 31.28],
   [32.65, 31.47],
   [34.79, 30.89],
   [36.53, 29.54],
   [37.7, 27.39],
   [38.13, 18.55]
  ],
  8.55,
  0x5c4534
 );
 for (const [a, b, c, d, h, wall, cloth] of [
  [69.52, 12.92, 66.88, 5.33, 22.66, 0xdcc3a4, 0x6b4036],
  [71.07, 18.65, 69.52, 12.92, 22.66, 0xe2be91, 0x486255],
  [75.34, 33.57, 71.07, 18.65, 27.96, 0xd5b296, 0x374d5c],
  [78.15, 43.35, 75.34, 33.57, 23.17, 0xe2ceb5, 0x8c3d32],
  [84.13, 68.12, 80.11, 54.28, 21.05, 0xe4c19b, metal],
  [88.7, 83.75, 84.13, 68.12, 22.19, 0xd6b49d, 0x744744]
 ])
  terraceFront(k, [a, b], [c, d], h, wall, cloth);
 front(k, [37.7, 18.5], [21.4, 15.7], L => {
  k.box([L / 2, 12.47, 0.15], [L, 8.09, 0.42], 0xe4cca6);
  for (const h of [9, 12.44, 16.2]) k.box([L / 2, h, 0.39], [L, 0.25, 0.53], stone);
  for (let i = 0; i < 5; i++) for (const h of [10.73, 14.31]) sash(k, (L * (i + 0.5)) / 5, h, 0.38, 1.47, 2.28, metal);
 });
 for (const [x, z] of [
  [69.7, 35.3],
  [71.2, 40.1],
  [74.7, 57.1]
 ])
  cafe(k, x, z, 1.91, cream);
 // Raised planting strips flank the memorial.
 for (const [a, b, c, d] of [
  [35, 81, 40, 63],
  [68, 82, 65, 62]
 ]) {
  const L = Math.hypot(c - a, d - b);
  for (const s of [-1, 1]) strip(k, [a + s * 2.55, b], [c + s * 2.55, d], 0.31, 0xc7b691, 0.397);
  for (let j = 0; j < 22; j++) {
   const x = a + ((c - a) * j) / 22,
    z = b + ((d - b) * j) / 22;
   const y = k.height(x, z) + 0.56;
   k.add(new T.IcosahedronGeometry(0.72, 1).scale(1.65, 0.81, 1), [x, y, z], j % 2 ? 0x496336 : 0x617641, 'leaves');
   k.add(new T.DodecahedronGeometry(0.31), [x + 1.5, y, z], j % 3 ? 0xc34938 : 0xe19355, 'leaves');
  }
 }
 for (const [x, z] of [
  [63, 34],
  [69, 58],
  [43, 13],
  [36, 34]
 ]) {
  k.post([x, k.height(x, z) + 0.71, z], 0.099, 0.091, 1.03, iron, 8);
 }
}
