import {type Kit, type Place, type XY, cream, glass, iron, oak, stone} from './shared/kit';
import {front} from './shared/craft';

// Wall feet from swissBUILDINGS3D 207AB8AA. The survey includes the half-hips
// and the terrace at the back. See docs/places/prussien.md for estimates.
const east: XY = [-1364, 77.05],
 north: XY = [-1371.79, 69.37],
 west: XY = [-1383.73, 81.46],
 south: XY = [-1375.96, 89.19];
const slate = 0x859eaf,
 paving = 0xbab09e,
 wood = 0x51392a;

function windowBay(k: Kit, x: number, y: number, h: number, shutters = true) {
 k.box([x, y, 0.07], [1, h, 0.12], glass, k.random() < 0.45 ? 'pane' : 'glass');
 k.fine(n => {
  n.box([x, y, 0.025], [1.32, h + 0.32, 0.1], stone);
  if (!shutters) return;
  n.box([x, y - h / 2 - 0.1, 0.13], [1.4, 0.15, 0.32], stone);
  n.box([x, y, 0.16], [0.062, h, 0.08], wood);
  for (const s of [-1, 1]) {
   n.box([x, y + (s * h) / 6, 0.15], [1, 0.045, 0.05], wood);
   const a = x + s * 0.85;
   n.box([a, y, 0.11], [0.51, h, 0.11], slate);
   // Pale rays on the blue-grey leaves, meeting at the hinges.
   for (const d of [-1, 1])
    n.bar([a - s * 0.22, y, 0.17], [a + s * 0.22, y + d * h * 0.44, 0.17], 0.025, cream, 4, 0.11);
  }
 });
}

function house(k: Kit) {
 const rows = [55.45, 58.75, 62];
 front(k, north, east, L => {
  for (const x of [2.17, L - 2.17]) {
   for (const y of rows) windowBay(k, x, y, 1.66);
   windowBay(k, x < L / 2 ? 3.65 : L - 3.65, 64.95, 1.08);
  }
  windowBay(k, L - 2.17, 52.65, 1.25);
  k.box([2.17, 52.52, 0.1], [1.18, 2.22, 0.18], oak);
  k.box([2.17, 52.55, 0.04], [1.64, 2.6, 0.13], stone);
  k.box([L / 2, 66, 0.25], [5.9, 0.18, 0.6], wood);
  k.box([L / 2, 66.95, -0.7], [1.05, 2.06, 0.8], cream);
  k.box([L / 2, 68.06, -0.7], [1.23, 0.2, 1], wood);
  // Flagstone apron and its retaining face above the downhill walk.
  k.box([L / 2, 48.1, 1.45], [L, 6.7, 3], paving);
  k.fine(n => {
   // Low stone edge on the gorge side of the court.
   n.box([L - 2.4, 51.65, 2.7], [4.8, 0.4, 0.48], 0x948a78);
   n.box([L - 2.4, 51.89, 2.7], [4.9, 0.09, 0.55], paving);
   n.box([L - 0.23, 51.65, 1.3], [0.46, 0.4, 2.4], 0x948a78);
   for (let i = 0; i < 9; i++) n.box([2.17, 51.6 + i * 0.24, 0.2], [1.14, 0.02, 0.035], wood);
   for (const x of [0.35, L - 0.35])
    for (let i = 0; i < 16; i++) n.box([x, 51.8 + i * 0.78, 0.045], [0.68, 0.37, 0.1], stone);
  });
 });
 front(k, east, south, L => {
  for (const y of rows) {
   for (let i = 0; i < 6; i++) windowBay(k, ((i + 0.5) * L) / 6, y, 1.66);
   k.box([L / 2, y + 1.36, 0.09], [L, 0.17, 0.24], stone);
  }
  for (const x of [11.4, 14.4]) windowBay(k, x, 52.9, 0.8, false);
  k.box([8.4, 52.75, 0.08], [2.15, 2.6, 0.16], wood);
 });
 // The west end has a short return just before the south corner.
 front(k, [-1376.64, 88.78], west, L => {
  for (const x of [2.2, L - 2.2]) for (const y of rows) windowBay(k, x, y, 1.66);
  for (const x of [3.5, L - 3.5]) windowBay(k, x, 64.92, 1.08);
  k.box([L / 2, 58.58, 0.09], [1.5, 8.6, 0.19], glass);
  k.fine(n => {
   for (const y of rows) n.box([L / 2, y, 0.21], [1.55, 0.1, 0.1], iron);
  });
 });
 front(k, west, north, L => {
  for (let i = 0; i < 5; i++)
   for (const y of [49, 52, 55.45, 58.75, 62]) windowBay(k, ((i + 0.5) * L) / 5, y, 1.2, false);
 });
}

function bandstand(k: Kit) {
 k.at([-1353, 52, 76], 0, () => {
  k.post([0, -0.88, 0], 3.65, 3.65, 0.96, paving, 8);
  k.post([0, -0.7, 0], 2.46, 2.46, 1.4, paving, 8);
  k.post([0, 3.26, 0], 2.78, 0.48, 1, iron, 8);
  for (let i = 0; i < 8; i++) k.at([0, 0, 0], (i * Math.PI) / 4, () => k.box([0, 1.4, 2.32], [0.08, 2.8, 0.08], iron));
  k.fine(n => {
   n.post([0, 3.95, 0], 0.18, 0.02, 0.5, iron, 8);
   for (let i = 0; i < 8; i++)
    n.at([0, 0, 0], ((i + 0.5) * Math.PI) / 4, () => {
     if (i === 5) return;
     for (const y of [0.13, 0.85, 1, 2.75]) n.box([0, y, 2.14], [1.8, 0.05, 0.05], iron);
     for (let j = -3; j <= 3; j++) n.box([j * 0.23, 0.5, 2.14], [0.028, 1, 0.028], iron);
    });
  });
 });
}

function mill(k: Kit) {
 k.at([-1363, 50.8, 58.6], -0.52, () => {
  k.bar([0, 0, -1.1], [0, 0, 1.1], 0.17, iron);
  for (const z of [-1, 1]) k.box([0, -1.75, z], [0.37, 3.8, 0.35], wood);
  const point = (j: number) => [1.88 * Math.cos((j * Math.PI) / 8), 1.88 * Math.sin((j * Math.PI) / 8)] as const;
  for (let i = 0; i < 16; i++) {
   const [x, y] = point(i),
    [u, v] = point(i + 1);
   k.bar([x, y, -0.7], [x, y, 0.7], 0.18, oak, 4);
   for (const z of [-0.53, 0.53]) k.bar([x, y, z], [u, v, z], 0.11, wood, 4);
   if (i % 2 === 0) k.bar([0, 0, 0], [x, y, 0], 0.1, wood, 5);
  }
 });
 // Outer guard of the existing OSM walk 967635170. Leave its deck intact.
 for (const [x, z, y, u, v, h] of [
  [-1361.69, 60.78, 48, -1370.49, 66.97, 46.3],
  [-1372.85, 65.96, 46.7, -1386.08, 78.9, 49]
 ]) {
  front(k, [u, v], [x, z], L => {
   for (const dy of [0.55, 1.05]) k.bar([0, y + dy, 0.88], [L, h + dy, 0.88], 0.045, iron, 5);
   for (let i = 0; i <= 8; i++) k.box([(i * L) / 8, y + ((h - y) * i) / 8 - 0.45, 0.88], [0.07, 3, 0.07], iron);
  });
 }
}
export const place: Place = {
 draw(k) {
  house(k);
  bandstand(k);
  k.fine(mill);
 }
};
