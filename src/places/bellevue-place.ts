import {type Kit, type Place, type XY, glass, iron} from './shared/kit';
import {front} from './shared/craft';

// Rue du Musée 1, the former Grand Hôtel Bellevue of 1861 beside the port
// (ID_80CD4140). The corners, the ground and the wall top are surveyed. The
// storeys, the seven bays of each side, the glazed top floor and its roof are
// read from the author's ground photographs of the lake and port sides. The
// street and garden sides repeat them. See docs/places/bellevue.md.
const wall = 0xd8c392,
 pale = 0xe8dcb8,
 base = 0xc3bfb3,
 joint = 0xaba79c,
 frame = 0x2c3032,
 roof = 0x34383a;
// South, east, north and west corners, 0.3 m outside the surveyed walls: the
// stone dressing stands in front of the shell, whose sides are not quite flat.
const corners: XY[] = [
 [275.06, 52.49],
 [295.73, 38.58],
 [282.19, 18.17],
 [261.31, 31.66]
];
const ground = 2.09,
 top = 26.75,
 bays = 7;
// The middle of each row of windows, its height and its width.
const rows = [
 [10.95, 2.7, 1.3],
 [15.55, 2.5, 1.3],
 [20.15, 2.1, 1.25],
 [23.75, 1.45, 1.15]
];

function pane(k: Kit, x: number, y: number, w: number, h: number, lite: boolean) {
 k.box([x, y, 0.13], [w + 0.36, h + 0.3, 0.16], pale);
 k.box([x, y, 0.19], [w, h, 0.07], glass, !lite && k.random() > 0.6 ? 'pane' : 'solid');
 k.box([x, y - h / 2 - 0.2, 0.2], [w + 0.6, 0.16, 0.34], pale);
 if (lite) return;
 k.fine(d => {
  d.box([x, y, 0.24], [0.06, h, 0.05], pale);
  d.box([x, y + h * 0.22, 0.24], [w, 0.05, 0.05], pale);
 });
}
function side(k: Kit, L: number, lake: boolean, lite: boolean) {
 const x0 = 1.95,
  step = (L - 2 * x0) / (bays - 1);
 k.box([L / 2, (9.1 + top) / 2, 0.02], [L, top - 9.1, 0.18], wall);
 // Grey stone ground floor in coursed blocks.
 k.box([L / 2, 5.3, 0.06], [L + 0.12, 7.6, 0.3], base);
 k.box([L / 2, ground + 0.45, 0.14], [L + 0.3, 1.5, 0.42], base);
 if (!lite)
  k.fine(d => {
   for (let y = 3.75; y < 9; y += 0.62) d.box([L / 2, y, 0.2], [L + 0.1, 0.05, 0.04], joint);
  });
 // Corner stones through the upper floors.
 for (const x of [0.55, L - 0.55]) {
  k.box([x, (9.4 + 25.2) / 2, 0.1], [1.1, 25.2 - 9.4, 0.3], pale);
  if (!lite)
   k.fine(d => {
    for (let y = 10; y < 25; y += 0.78) d.box([x, y, 0.24], [1.14, 0.05, 0.04], wall);
   });
 }
 k.box([L / 2, 9.25, 0.28], [L + 0.5, 0.3, 0.62], pale);
 k.box([L / 2, 18.25, 0.2], [L + 0.34, 0.24, 0.46], pale);
 k.box([L / 2, 22.25, 0.14], [L + 0.2, 0.14, 0.32], pale);
 // Frieze, brackets and the cornice under the terrace.
 k.box([L / 2, 25.4, 0.16], [L + 0.26, 0.5, 0.36], pale);
 k.box([L / 2, 26.05, 0.42], [L + 0.84, 0.28, 0.88], pale);
 k.box([L / 2, 26.47, 0.62], [L + 1.24, 0.56, 1.28], pale);
 if (!lite)
  k.fine(d => {
   for (let x = 0.2; x < L; x += 0.62) d.box([x, 25.78, 0.42], [0.26, 0.28, 0.5], pale);
  });
 for (let i = 0; i < bays; i++) {
  const x = x0 + i * step;
  for (const [y, h, w] of rows) {
   pane(k, x, y, w, h, lite);
   if (y < 16) k.box([x, y + h / 2 + 0.36, 0.26], [w + 0.7, 0.16, 0.42], pale);
  }
  // Ground floor: tall openings, the doors in the middle of the lake side.
  const door = lake && i > 1 && i < 5;
  k.box([x, door ? 5.1 : 5.7, 0.19], [1.9, door ? 5.4 : 4.2, 0.1], pale);
  k.box([x, door ? 5 : 5.6, 0.23], [1.5, door ? 5 : 3.8, 0.06], glass);
  if (!lite)
   k.fine(d => {
    d.box([x, door ? 5 : 5.6, 0.27], [0.07, door ? 5 : 3.8, 0.05], frame);
    d.box([x, 6.6, 0.27], [1.5, 0.07, 0.05], frame);
   });
 }
 // One balcony over the three middle bays, on iron brackets.
 const w = 2 * step + 2.5;
 k.box([L / 2, 9.32, 0.78], [w, 0.2, 1.1], pale);
 k.box([L / 2, 10.4, 1.29], [w, 0.06, 0.07], iron);
 if (lite) return k.box([L / 2, 9.9, 1.29], [w, 0.9, 0.04], iron);
 k.fine(d => {
  for (let x = -w / 2; x <= w / 2 + 0.01; x += 0.16) d.box([L / 2 + x, 9.9, 1.29], [0.03, 0.96, 0.03], iron);
  for (const s of [-1, 1]) d.box([L / 2 + (s * w) / 2, 9.9, 0.78], [0.03, 0.96, 1.05], iron);
 });
}
function draw(k: Kit, lite = false) {
 for (let i = 0; i < 4; i++) front(k, corners[(i + 1) % 4], corners[i], L => side(k, L, i === 0, lite));
 const [s, e, n] = corners;
 const x = (s[0] + n[0]) / 2,
  z = (s[1] + n[1]) / 2,
  L = Math.hypot(e[0] - s[0], e[1] - s[1]);
 k.at([x, 0, z], Math.atan2(s[1] - e[1], e[0] - s[0]), () => {
  // The terrace around the glazed top floor, and stone urns on its corners.
  k.box([0, top + 0.03, 0], [L + 1.5, 0.1, L + 1.5], 0xb9b4a8);
  for (const a of [-1, 1])
   for (const b of [-1, 1]) {
    const p = L / 2 + 0.3;
    k.post([a * p, top + 0.45, b * p], 0.26, 0.2, 0.8, joint, 8);
    k.post([a * p, top + 1.05, b * p], 0.3, 0.12, 0.5, frame, 8);
   }
  // The floor added on the roof: glass set back behind the cornice, under a
  // wide low roof of dark metal.
  const g = L - 3.6,
   h = 3.1;
  k.box([0, top + h / 2, 0], [g, h, g], glass, 'glass');
  k.box([0, top + 0.2, 0], [g + 0.1, 0.3, g + 0.1], frame);
  k.box([0, top + h - 0.1, 0], [g + 0.14, 0.24, g + 0.14], frame);
  for (const c of [-1, 1])
   for (let i = 0; i <= 12; i++) {
    const t = -g / 2 + (i * g) / 12;
    if (lite && i % 3) continue;
    k.box([t, top + h / 2, (c * g) / 2], [0.09, h, 0.12], frame);
    k.box([(c * g) / 2, top + h / 2, t], [0.12, h, 0.09], frame);
   }
  k.box([0, top + h + 0.13, 0], [L + 2.6, 0.26, L + 2.6], roof);
  k.at([0, 0, 0], Math.PI / 4, () =>
   k.post([0, top + h + 0.66, 0], (L + 2.2) / Math.SQRT2, (L * 0.42) / Math.SQRT2, 0.8, roof, 4)
  );
  k.box([0, top + h + 1.1, 0], [L * 0.36, 0.12, L * 0.36], 0x20262c);
 });
}

export const place: Place = {draw: k => draw(k), far: k => draw(k, true), limestone: true};
export {corners, ground, top};
