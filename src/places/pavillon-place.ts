import * as T from 'three';
import {puryPavilion} from '../buildings/puryPavilion';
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
 const panels = new Map<number, number[]>();
 puryPavilion((colour, _finish, ...points) => {
  const vertices = panels.get(colour) ?? [];
  for (let i = 2; i < points.length; i++) vertices.push(...points[0], ...points[i - 1], ...points[i]);
  panels.set(colour, vertices);
 }, true);
 for (const [colour, positions] of panels) {
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  shape.computeVertexNormals();
  k.add(
   shape,
   [0, 0, 0],
   colour,
   colour === 0xfaf3dc ? 'lamp' : colour === 0x597679 || colour === 0x7c9390 ? 'pane' : 'solid'
  );
 }
 for (const [x, z, a] of [
  [53.2, 32.4, -0.2],
  [60.1, 26.3, 1.31],
  [51.04, 26, -1.71]
 ])
  k.bench(x, k.height(x, z) + 0.24, z, a);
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
  [39, 81, 44, 63],
  [68, 82, 65, 62]
 ]) {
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
